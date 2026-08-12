import Navbar from "../components/Navbar";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import SessionFilterBar from "@/components/SessionFilterBar";
import SessionLaunchGrid from "@/components/SessionLaunchGrid";
import MoodTrendChart from "@/components/MoodTrendChart";
import SessionHistoryList from "@/components/SessionHistoryList";
import { CoachingSessionType } from "@/types/CoachingSession";
import { useAuthSession } from "@/hooks/useAuthSession";
import { fetchUserSessions } from "@/utils/sessions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Phone, MessageSquare, Video, Clock, Loader2, AlertCircle } from "lucide-react"; // Added AlertCircle
import { toast } from "sonner"; // Import toast
import { Link } from "react-router-dom"; // Import Link for subscription management

// Page state and main component logic
export default function CoachingDashboard() {
  const { user, isLoading: userLoading } = useAuthSession();
  const [filterType, setFilterType] = useState<CoachingSessionType | "all">("all");
  const [dateRange, setDateRange] = useState<{ start: Date | null; end: Date | null }>({ start: null, end: null });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [viewSummary, setViewSummary] = useState<{ open: boolean; session?: any }>({ open: false });
  const [callingDedicatedLine, setCallingDedicatedLine] = useState(false); // New state for call loading

  // Load user's session history and profile from Supabase
  const { data, isLoading, error } = useQuery({
    queryKey: ["sessions", user?.clarity_user_id], // Use clarity_user_id
    queryFn: async () => {
      if (!user?.clarity_user_id) return { sessions: [], userProfile: null }; // Use clarity_user_id
      const { data, error } = await fetchUserSessions(user.clarity_user_id); // Use clarity_user_id
      if (error) throw error;
      return data || { sessions: [], userProfile: null };
    },
    enabled: !!user?.clarity_user_id, // Enable when clarity_user_id is available
  });

  // Utility to filter dates
  function isDateInRange(date: Date, start: Date | null, end: Date | null) {
    if (!start && !end) return true;
    if (start && end) return date >= start && date <= end;
    if (start) return date >= start;
    if (end) return date <= end;
    return true;
  }

  const userProfile = data?.userProfile;
  const currentPlan = userProfile?.current_plan || "No active plan";
  const hoursRemaining = userProfile?.hours_remaining || 0;
  const hasDedicatedLine = userProfile?.has_dedicated_line || false;
  const userPhoneNumber = userProfile?.phone_number; // Get user's phone number

  const canStartSession = hoursRemaining > 0;
  const isLowOnHours = hoursRemaining > 0 && hoursRemaining < 1; // Less than 1 hour remaining

  const handleInitiateDedicatedCall = async () => {
    if (!user?.id) { // This user.id is auth.users.id, correct for edge function
      toast.error("You must be logged in to use the dedicated line.");
      return;
    }
    if (!hasDedicatedLine) {
      toast.info("You need to enable the dedicated phone line in your account preferences.");
      return;
    }
    if (!userPhoneNumber) {
      toast.info("Please set your phone number in account preferences to use the dedicated line.");
      return;
    }
    if (!canStartSession) {
      toast.error("You have no hours remaining. Please update your subscription.", { duration: 5000 });
      return;
    }

    setCallingDedicatedLine(true);
    toast.loading("Initiating call to your dedicated line...", { id: "dedicated-call-toast" });

    try {
      const { data, error } = await supabase.functions.invoke('initiate-twilio-call', {
        body: { user_id: user.id }, // Use user.id (auth.users.id) for edge function
      });

      if (error) {
        console.error("Error initiating Twilio call:", error);
        toast.error("Failed to initiate call. Please check your phone number and try again.", { id: "dedicated-call-toast" });
      } else {
        console.log("Call initiated:", data);
        toast.success("Call initiated! Your phone should ring shortly.", { id: "dedicated-call-toast" });
      }
    } catch (err) {
      console.error("Unexpected error during dedicated call initiation:", err);
      toast.error("An unexpected error occurred. Please try again.", { id: "dedicated-call-toast" });
    } finally {
      setCallingDedicatedLine(false);
    }
  };


  if (userLoading || isLoading) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center">
        <Loader2 className="animate-spin text-brand-brown h-8 w-8" />
        <p className="text-muted-foreground mt-4">Loading your dashboard...</p>
      </div>
    );
  }
  if (!user || !user.clarity_user_id) { // Also check for clarity_user_id
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center text-center p-4">
        <h1 className="text-2xl font-bold text-brand-brown mb-4">Access Denied</h1>
        <p className="text-muted-foreground mb-6">Please log in to view your dashboard.</p>
        <Button onClick={() => window.location.href = "/auth?mode=login"} className="bg-brand-clay text-brand-brown hover:bg-brand-rose/80">
          Go to Login
        </Button>
      </div>
    );
  }

  if (error) {
    return <div className="max-w-2xl mx-auto py-16 text-center text-destructive">Error loading dashboard: {error.message}</div>;
  }

  const allSessions = (data?.sessions || []).map((s: any) => ({
    id: s.id,
    type: s.session_type,
    startedAt: s.started_at,
    endedAt: s.ended_at,
    summary: s.conversation_summary,
    moodBefore: s.mood_before,
    moodAfter: s.mood_after,
  }));

  // Filtered sessions
  const filteredSessions = allSessions.filter(s => {
    const date = new Date(s.startedAt);
    const matchType = filterType === "all" || s.type === filterType;
    const matchDate = isDateInRange(date, dateRange.start, dateRange.end);
    return matchType && matchDate;
  });

  // Mood chart data per session as line segment
  const moodChartData = filteredSessions
    .filter(s => typeof s.moodBefore === "number" && typeof s.moodAfter === "number")
    .map(s => ({
      id: s.id,
      type: s.type,
      date: new Date(s.startedAt).toLocaleDateString(),
      moodBefore: s.moodBefore,
      moodAfter: s.moodAfter,
    }));

  // Routing for launch
  const handleLaunch = (type: "chat" | "voice" | "video") => {
    if (!canStartSession) {
      toast.error("You have no hours remaining. Please update your subscription.", { duration: 5000 });
      return;
    }
    window.location.assign(`/coaching/${type}`);
  };

  return (
    <div className="min-h-screen bg-background text-muted flex flex-col">
      <Navbar />
      <div className="max-w-2xl mx-auto py-12 px-4"> {/* Increased vertical padding */}
        <h1 className="text-3xl font-bold mb-8 text-center text-brand-brown">Your Coaching Dashboard</h1>

        {/* User Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-10"> {/* Increased gap and bottom margin */}
          <Card className="bg-brand-clay border border-border shadow-md"> {/* Updated card styling */}
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-brand-brown">Current Plan</CardTitle>
              <MessageSquare className="h-4 w-4 text-brand-brown" /> {/* Icon color */}
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold capitalize text-brand-brown">{currentPlan.replace('_', ' ')}</div> {/* Text color */}
              <p className="text-xs text-muted-foreground">Your active subscription</p>
            </CardContent>
          </Card>
          <Card className="bg-brand-clay border border-border shadow-md"> {/* Updated card styling */}
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-brand-brown">Hours Remaining</CardTitle>
              <Clock className="h-4 w-4 text-brand-brown" /> {/* Icon color */}
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-brand-brown">{hoursRemaining.toFixed(2)} hrs</div> {/* Text color, fixed to 2 decimal places */}
              <p className="text-xs text-muted-foreground">Available coaching time</p>
            </CardContent>
          </Card>
          <Card className="bg-brand-clay border border-border shadow-md"> {/* Updated card styling */}
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-brand-brown">Dedicated Line</CardTitle>
              <Phone className="h-4 w-4 text-brand-brown" /> {/* Icon color */}
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-brand-brown">{hasDedicatedLine ? "Active" : "Inactive"}</div> {/* Text color */}
              <p className="text-xs text-muted-foreground">Phone coaching add-on</p>
            </CardContent>
          </Card>
        </div>

        {/* Hours Remaining Warning */}
        {!canStartSession && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative mb-6 flex items-center gap-3">
            <AlertCircle className="h-5 w-5" />
            <div>
              <span className="font-bold">No hours remaining!</span> Your coaching sessions are currently paused.
              Please <Link to="/account/subscription" className="underline font-semibold">update your subscription</Link> to continue.
            </div>
          </div>
        )}
        {isLowOnHours && (
          <div className="bg-yellow-100 border border-yellow-400 text-yellow-700 px-4 py-3 rounded relative mb-6 flex items-center gap-3">
            <AlertCircle className="h-5 w-5" />
            <div>
              <span className="font-bold">Low on hours!</span> You have less than 1 hour remaining.
              Consider <Link to="/account/subscription" className="underline font-semibold">updating your subscription</Link> soon.
            </div>
          </div>
        )}

        <h2 className="text-2xl font-bold mb-6 text-center text-brand-brown">Start a Coaching Session</h2> {/* Text color and bottom margin */}
        <SessionLaunchGrid onLaunch={handleLaunch} />

        {hasDedicatedLine && userPhoneNumber ? (
          <div className="text-center mb-8">
            <button
              onClick={handleInitiateDedicatedCall}
              disabled={callingDedicatedLine || !canStartSession}
              className="rounded bg-brand-coral px-8 py-3 font-semibold text-white text-lg shadow-xl hover:bg-brand-coral/90 transition disabled:opacity-70 flex items-center justify-center mx-auto"
            >
              {callingDedicatedLine ? (
                <>
                  <Loader2 className="animate-spin mr-2 h-5 w-5" /> Calling {userPhoneNumber}...
                </>
              ) : (
                <>
                  <Phone className="mr-2 h-5 w-5" /> Call Dedicated Line
                </>
              )}
            </button>
            <p className="text-sm text-muted-foreground mt-2">
              We'll call your registered phone number ({userPhoneNumber}).
            </p>
          </div>
        ) : (
          <p className="text-center text-muted-foreground text-sm mb-8">
            Enable the <Link to="/account/preferences" className="underline text-brand-coral hover:text-brand-brown">Dedicated Phone Line</Link> in your preferences to use phone coaching.
          </p>
        )}


        <SessionFilterBar
          filterType={filterType}
          setFilterType={setFilterType}
          dateRange={dateRange}
          setDateRange={setDateRange}
        />
        <MoodTrendChart data={moodChartData} />
        <SessionHistoryList
          sessions={filteredSessions}
          onViewSummary={session => setViewSummary({ open: true, session })}
          viewSummary={viewSummary}
          onCloseSummary={() => setViewSummary({ open: false })}
        />
      </div>
    </div>
  );
}