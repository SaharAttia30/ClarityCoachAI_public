import { useState } from "react";
import SessionTimer from "@/components/SessionTimer";
import MoodPrompt from "@/components/MoodPrompt";
import { useAuthSession } from "@/hooks/useAuthSession";
import { insertCoachingSession } from "@/utils/sessions";
import { Link } from "react-router-dom"; // Import Link
import { ArrowLeft } from "lucide-react"; // Import ArrowLeft icon
import { toast } from "sonner"; // Import toast
import { supabase } from "@/integrations/supabase/client"; // Import supabase

type Mood = number | null;

export default function VideoSession() {
  const { user } = useAuthSession();
  // Session
  const [sessionStarted, setSessionStarted] = useState(false);
  const [sessionEnded, setSessionEnded] = useState(false);
  const [startedAt, setStartedAt] = useState<Date | null>(null);
  const [endedAt, setEndedAt] = useState<Date | null>(null);

  // Mood
  const [moodBefore, setMoodBefore] = useState<Mood>(null);
  const [moodAfter, setMoodAfter] = useState<Mood>(null);
  const [showMoodPrompt, setShowMoodPrompt] = useState<"before" | "after" | null>("before");

  // Summary
  const [summary, setSummary] = useState<string | null>(null);
  const [isGeneratingSummary, setIsGeneratingSummary] = useState(false);

  // Save session to Supabase
  async function saveSession(generatedSummary: string) {
    if (
      user?.clarity_user_id && // Use clarity_user_id here
      sessionStarted && sessionEnded &&
      startedAt && endedAt &&
      moodBefore !== null && moodAfter !== null
    ) {
      await insertCoachingSession({
        type: "video",
        startedAt,
        endedAt,
        moodBefore,
        moodAfter,
        summary: generatedSummary,
        clarityUserId: user.clarity_user_id, // Use clarity_user_id here
      });
      toast.success("Session saved successfully!");
    }
  }

  const generateSessionSummary = async () => {
    setIsGeneratingSummary(true);
    toast.loading("Generating session summary...", { id: "summary-toast" });
    try {
      // In a real scenario, you would send the video transcript/summary to an AI for summarization.
      // For now, we'll use a placeholder.
      const placeholderSummary = "This is a placeholder summary for your video session. In a full implementation, the video transcript would be sent to an AI for summarization.";
      setSummary(placeholderSummary);
      toast.success("Summary generated!", { id: "summary-toast" });
      return placeholderSummary;
    } catch (err) {
      console.error("Error generating summary:", err);
      toast.error("Failed to generate summary. Please try again.", { id: "summary-toast" });
      setSummary("Summary generation failed.");
      return null;
    } finally {
      setIsGeneratingSummary(false);
    }
  };

  const handleStart = (score: number) => {
    setMoodBefore(score);
    setSessionStarted(true);
    setStartedAt(new Date());
    setShowMoodPrompt(null);
  };
  const handleEnd = async (score: number) => {
    setMoodAfter(score);
    setSessionEnded(true);
    setEndedAt(new Date());
    setShowMoodPrompt(null);
    const generatedSummary = await generateSessionSummary();
    if (generatedSummary) {
      saveSession(generatedSummary);
    }
  };

  return (
    <div className="max-w-lg mx-auto pt-10 px-4 text-center">
      <Link to="/coaching" className="flex items-center text-brand-brown hover:text-brand-coral mb-4">
        <ArrowLeft className="h-4 w-4 mr-2" /> Back to Dashboard
      </Link>
      <h1 className="text-2xl font-bold mb-4">Video Coaching</h1>
      <div className="border rounded-lg bg-brand-clay p-8 mb-4 flex flex-col items-center">
        <div className="w-48 h-48 rounded-full bg-gray-200 mb-4 flex items-center justify-center text-6xl">🎥</div>
        <div className="text-lg mb-3">Your AI therapist avatar will appear here.</div>
        <div className="text-gray-500 mb-2">Animated video coaching coming soon.</div>
      </div>
      {/* Session Timer */}
      <div className="flex justify-center mb-4">
        <SessionTimer startedAt={startedAt} running={sessionStarted && !sessionEnded} endedAt={endedAt} />
      </div>
      <div className="flex flex-col gap-2 items-center">
        {(!sessionStarted || sessionEnded) ? (
          <>
            {!sessionStarted && (
              <button
                className="bg-brand-clay text-brand-brown font-bold px-5 py-2 rounded shadow"
                onClick={() => setShowMoodPrompt("before")}
              >
                Start Session
              </button>
            )}
            {sessionEnded && (
              <>
                <div className="mb-2">
                  <span className="font-bold">Summary:</span>
                  <div className="text-sm">{isGeneratingSummary ? "Generating summary..." : summary || "No summary available."}</div>
                </div>
                <button
                  className="bg-gray-300 text-gray-700 font-bold px-5 py-2 rounded shadow"
                  disabled
                >
                  Session Ended
                </button>
              </>
            )}
          </>
        ) : (
          <button
            className="bg-brand-clay text-brand-brown font-semibold px-3 py-2 rounded shadow"
            type="button"
            onClick={() => setShowMoodPrompt("after")}
          >
            End
          </button>
        )}
      </div>
      {/* Mood Prompts */}
      <MoodPrompt
        open={showMoodPrompt === "before"}
        beforeOrAfter="before"
        onSubmit={handleStart}
      />
      <MoodPrompt
        open={showMoodPrompt === "after"}
        beforeOrAfter="after"
        onSubmit={handleEnd}
      />
    </div>
  );
}