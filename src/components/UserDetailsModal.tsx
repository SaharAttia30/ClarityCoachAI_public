import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Loader2, Mail, Phone, CalendarDays, Clock, BookOpen, Target, CreditCard, ExternalLink, MessageSquare, ToggleLeft, ToggleRight } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"; // Import useMutation and useQueryClient
import { supabase } from "@/integrations/supabase/client";
import { fetchUserSessions } from "@/utils/sessions";
import { fetchJournalEntries } from "@/utils/journal";
import { fetchGoals } from "@/utils/goals";
import { updateUserSubscriptionDetails } from "@/utils/admin"; // Import new admin utility
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

interface UserDetailsModalProps {
  userId: string | null; // This is auth.users.id
  open: boolean;
  onClose: () => void;
}

export default function UserDetailsModal({ userId, open, onClose }: UserDetailsModalProps) {
  const queryClient = useQueryClient();
  const [editHours, setEditHours] = useState<number | null>(null);
  const [editDedicatedLine, setEditDedicatedLine] = useState<boolean>(false);
  const [isSavingSubscription, setIsSavingSubscription] = useState(false);

  // Step 1: Fetch clarity_users.id and other profile details using auth.users.id
  const { data: userProfile, isLoading: profileLoading, error: profileError } = useQuery({
    queryKey: ["userDetailsProfile", userId],
    queryFn: async () => {
      if (!userId) return null;
      const { data, error } = await supabase
        .from("clarity_users")
        .select("*, auth_users:auth.users(email, created_at)") // Fetch email and created_at from auth.users
        .eq("user_id", userId) // Match auth.users.id with clarity_users.user_id
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!userId && open,
    onSuccess: (data) => {
      // Initialize edit states when profile loads
      setEditHours(data?.hours_remaining || 0);
      setEditDedicatedLine(data?.has_dedicated_line || false);
    }
  });

  const clarityUserId = userProfile?.id; // This is the PK from clarity_users

  // Step 2: Fetch user sessions using clarity_users.id
  const { data: sessionsData, isLoading: sessionsLoading, error: sessionsError } = useQuery({
    queryKey: ["userDetailsSessions", clarityUserId],
    queryFn: async () => {
      if (!clarityUserId) return { sessions: [], userProfile: null };
      const { data, error } = await fetchUserSessions(clarityUserId); // Use clarityUserId
      if (error) throw error;
      return data;
    },
    enabled: !!clarityUserId && open,
  });

  // Step 3: Fetch user journal entries using clarity_users.id
  const { data: journalEntries, isLoading: journalLoading, error: journalError } = useQuery({
    queryKey: ["userDetailsJournal", clarityUserId],
    queryFn: async () => {
      if (!clarityUserId) return [];
      const { data, error } = await fetchJournalEntries(clarityUserId); // Use clarityUserId
      if (error) throw error;
      return data;
    },
    enabled: !!clarityUserId && open,
  });

  // Step 4: Fetch user goals using clarity_users.id
  const { data: userGoals, isLoading: goalsLoading, error: goalsError } = useQuery({
    queryKey: ["userDetailsGoals", clarityUserId],
    queryFn: async () => {
      if (!clarityUserId) return [];
      const { data, error } = await fetchGoals(clarityUserId); // Use clarityUserId
      if (error) throw error;
      return data;
    },
    enabled: !!clarityUserId && open,
  });

  const updateSubscriptionMutation = useMutation({
    mutationFn: updateUserSubscriptionDetails,
    onMutate: () => {
      setIsSavingSubscription(true);
      toast.loading("Updating subscription details...", { id: "update-sub-toast" });
    },
    onSuccess: () => {
      toast.success("Subscription details updated!", { id: "update-sub-toast" });
      queryClient.invalidateQueries({ queryKey: ["userDetailsProfile", userId] });
      queryClient.invalidateQueries({ queryKey: ["adminSubscriptions"] }); // Invalidate admin table
    },
    onError: (error) => {
      toast.error(`Failed to update subscription: ${error.message}`, { id: "update-sub-toast" });
    },
    onSettled: () => {
      setIsSavingSubscription(false);
    }
  });

  const handleSaveSubscriptionDetails = () => {
    if (!clarityUserId || editHours === null) {
      toast.error("User ID or hours are missing.");
      return;
    }
    updateSubscriptionMutation.mutate({
      clarityUserId: clarityUserId,
      hoursRemaining: editHours,
      hasDedicatedLine: editDedicatedLine,
    });
  };

  const handleManageUserSubscription = async (stripeCustomerId: string) => {
    if (!stripeCustomerId) {
      toast.error("This user does not have a Stripe Customer ID linked yet.");
      return;
    }
    toast.loading("Redirecting to Stripe Customer Portal...", { id: "stripe-portal-redirect" });

    try {
      const { data, error } = await supabase.functions.invoke('create-customer-portal-session-for-user', {
        body: { stripe_customer_id: stripeCustomerId },
      });

      if (error) {
        console.error("Error creating customer portal session for user:", error);
        toast.error("Failed to open subscription portal for this user. Please try again.", { id: "stripe-portal-redirect" });
        return;
      }

      if (data && (data as any).url) {
        window.open((data as any).url, '_blank'); // Open in new tab
        toast.dismiss("stripe-portal-redirect");
      } else {
        toast.error("Failed to get portal URL for this user.", { id: "stripe-portal-redirect" });
      }
    } catch (err) {
      console.error("Unexpected error during portal session creation:", err);
      toast.error("An unexpected error occurred. Please try again.", { id: "stripe-portal-redirect" });
    }
  };

  const isLoadingAny = profileLoading || sessionsLoading || journalLoading || goalsLoading;
  const hasError = profileError || sessionsError || journalError || goalsError;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px] bg-brand-clay max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-brand-brown">User Details</DialogTitle>
          <DialogDescription className="text-muted-foreground">
            Comprehensive information for user: {userProfile?.auth_users?.email || "N/A"}
          </DialogDescription>
        </DialogHeader>

        {isLoadingAny ? (
          <div className="flex flex-col items-center justify-center py-8">
            <Loader2 className="animate-spin text-brand-brown h-8 w-8" />
            <p className="text-muted-foreground mt-4">Loading user data...</p>
          </div>
        ) : hasError ? (
          <div className="text-red-600 text-center py-8">
            Error loading user details: {hasError.message}
          </div>
        ) : userProfile ? (
          <div className="space-y-6 text-brand-brown">
            {/* Basic Info */}
            <div className="p-4 border rounded-md bg-white shadow-sm">
              <h3 className="font-semibold text-lg mb-2">General Information</h3>
              <div className="flex items-center gap-2 text-sm mb-2">
                <Mail className="h-4 w-4 text-brand-coral" /> Email: {userProfile.auth_users?.email}
                {userProfile.auth_users?.email && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => window.location.href = `mailto:${userProfile.auth_users?.email}`}
                    className="ml-auto text-brand-brown hover:bg-brand-rose/20"
                  >
                    Send Email
                  </Button>
                )}
              </div>
              <p className="flex items-center gap-2 text-sm"><CalendarDays className="h-4 w-4 text-brand-coral" /> Joined: {new Date(userProfile.auth_users?.created_at || userProfile.created_at).toLocaleDateString()}</p>
              {userProfile.phone_number && (
                <p className="flex items-center gap-2 text-sm"><Phone className="h-4 w-4 text-brand-coral" /> Phone: {userProfile.phone_number}</p>
              )}
            </div>

            {/* Subscription Info & Manual Adjustment */}
            <div className="p-4 border rounded-md bg-white shadow-sm">
              <h3 className="font-semibold text-lg mb-2">Subscription & Plan</h3>
              <p className="text-sm">Current Plan: <span className="font-medium capitalize">{userProfile.current_plan?.replace('_', ' ') || "None"}</span></p>
              <p className="text-sm">Hours Remaining: <span className="font-medium">{userProfile.hours_remaining ?? "N/A"}</span></p>
              <p className="text-sm">Dedicated Line: <span className="font-medium">{userProfile.has_dedicated_line ? "Yes" : "No"}</span></p>
              
              <div className="mt-4 pt-4 border-t border-border">
                <h4 className="font-semibold text-base mb-3">Manual Adjustments</h4>
                <div className="mb-3">
                  <Label htmlFor="edit-hours" className="block mb-1 text-sm">Hours Remaining</Label>
                  <Input
                    id="edit-hours"
                    type="number"
                    step="0.01"
                    value={editHours !== null ? editHours : ""}
                    onChange={(e) => setEditHours(parseFloat(e.target.value))}
                    className="bg-brand-sand text-brand-brown border-border focus:border-brand-coral"
                    disabled={isSavingSubscription}
                  />
                </div>
                <div className="flex items-center justify-between mb-4">
                  <Label htmlFor="edit-dedicated-line" className="text-sm">Dedicated Line Active</Label>
                  <Switch
                    id="edit-dedicated-line"
                    checked={editDedicatedLine}
                    onCheckedChange={setEditDedicatedLine}
                    disabled={isSavingSubscription}
                  />
                </div>
                <Button
                  onClick={handleSaveSubscriptionDetails}
                  disabled={isSavingSubscription || editHours === null}
                  className="w-full bg-brand-coral text-white hover:bg-brand-coral/90 transition"
                >
                  {isSavingSubscription ? <Loader2 className="animate-spin mr-2" /> : null}
                  Save Adjustments
                </Button>
              </div>

              {userProfile.stripe_customer_id && (
                <Button
                  onClick={() => handleManageUserSubscription(userProfile.stripe_customer_id!)}
                  className="mt-4 w-full bg-brand-clay text-brand-brown hover:bg-brand-rose/80 transition"
                >
                  Manage Subscription (Stripe) <ExternalLink className="ml-2 h-4 w-4" />
                </Button>
              )}
            </div>

            {/* Activity Summary */}
            <div className="p-4 border rounded-md bg-white shadow-sm">
              <h3 className="font-semibold text-lg mb-2">Activity Summary</h3>
              <p className="flex items-center gap-2 text-sm"><MessageSquare className="h-4 w-4 text-brand-coral" /> Total Sessions: {sessionsData?.sessions?.length || 0}</p>
              <p className="flex items-center gap-2 text-sm"><BookOpen className="h-4 w-4 text-brand-coral" /> Total Journal Entries: {journalEntries?.length || 0}</p>
              <p className="flex items-center gap-2 text-sm"><Target className="h-4 w-4 text-brand-coral" /> Total Goals: {userGoals?.length || 0}</p>
            </div>

            {/* Recent Sessions (with conversation history) */}
            {sessionsData?.sessions && sessionsData.sessions.length > 0 && (
              <div className="p-4 border rounded-md bg-white shadow-sm">
                <h3 className="font-semibold text-lg mb-2">Recent Sessions</h3>
                <ul className="list-disc list-inside text-sm space-y-3">
                  {sessionsData.sessions.slice(0, 5).map((session: any) => (
                    <li key={session.id}>
                      <span className="capitalize font-medium">{session.session_type}</span> on {new Date(session.started_at).toLocaleDateString()}
                      {session.conversation_summary && `: ${session.conversation_summary.substring(0, 80)}...`}
                      {session.conversation_history && Array.isArray(session.conversation_history) && session.conversation_history.length > 0 && (
                        <div className="mt-2 p-2 bg-brand-sand rounded-md text-xs max-h-40 overflow-y-auto">
                          <h4 className="font-semibold mb-1">Conversation Transcript:</h4>
                          {session.conversation_history.map((msg: any, msgIdx: number) => (
                            <p key={msgIdx} className={`${msg.sender === 'user' ? 'text-right' : 'text-left'} mb-1`}>
                              <span className={`inline-block px-2 py-1 rounded ${msg.sender === 'user' ? 'bg-brand-rose text-brand-brown' : 'bg-brand-clay text-brand-brown'}`}>
                                {msg.sender === 'user' ? 'You' : 'AI'}: {msg.content}
                              </span>
                            </p>
                          ))}
                        </div>
                      )}
                    </li>
                  ))}
                  {sessionsData.sessions.length > 5 && (
                    <li className="italic text-muted-foreground">...and {sessionsData.sessions.length - 5} more.</li>
                  )}
                </ul>
              </div>
            )}

            {/* Recent Journal Entries */}
            {journalEntries && journalEntries.length > 0 && (
              <div className="p-4 border rounded-md bg-white shadow-sm">
                <h3 className="font-semibold text-lg mb-2">Recent Journal Entries</h3>
                <ul className="list-disc list-inside text-sm space-y-3">
                  {journalEntries.slice(0, 5).map((entry: any) => (
                    <li key={entry.id}>
                      {new Date(entry.created_at).toLocaleDateString()}:
                      <div className="mt-1 p-2 bg-brand-sand rounded-md text-xs max-h-40 overflow-y-auto whitespace-pre-wrap">
                        {entry.entry_text}
                      </div>
                      {entry.ai_generated_summary && (
                        <div className="mt-1 p-2 bg-brand-sand rounded-md text-xs max-h-40 overflow-y-auto">
                          <h4 className="font-semibold mb-1">AI Analysis:</h4>
                          {entry.ai_generated_summary}
                        </div>
                      )}
                    </li>
                  ))}
                  {journalEntries.length > 5 && (
                    <li className="italic text-muted-foreground">...and {journalEntries.length - 5} more.</li>
                  )}
                </ul>
              </div>
            )}

            {/* Recent Goals */}
            {userGoals && userGoals.length > 0 && (
              <div className="p-4 border rounded-md bg-white shadow-sm">
                <h3 className="font-semibold text-lg mb-2">Recent Goals</h3>
                <ul className="list-disc list-inside text-sm space-y-1">
                  {userGoals.slice(0, 5).map((goal: any) => (
                    <li key={goal.id}>
                      {goal.goal_title} ({goal.progress_percentage || 0}% complete)
                      {goal.completed_at ? " (Completed)" : ""}
                    </li>
                  ))}
                  {userGoals.length > 5 && (
                    <li className="italic text-muted-foreground">...and {userGoals.length - 5} more.</li>
                  )}
                </ul>
              </div>
            )}
          </div>
        ) : (
          <p className="text-center text-muted-foreground py-8">No user selected or data available.</p>
        )}

        <div className="flex justify-end mt-6">
          <Button onClick={onClose} className="bg-brand-rose text-brand-brown hover:bg-brand-rose/80">Close</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}