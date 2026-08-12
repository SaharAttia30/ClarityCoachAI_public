import { useState, useRef, useEffect } from "react";
import SessionTimer from "@/components/SessionTimer";
import MoodPrompt from "@/components/MoodPrompt";
import { useAuthSession } from "@/hooks/useAuthSession";
import { insertCoachingSession, fetchUserSessions } from "@/utils/sessions"; // Import fetchUserSessions
import { Link } from "react-router-dom";
import { ArrowLeft, Phone, Loader2 } from "lucide-react"; // Import Loader2
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import GoogleLive, { GoogleLiveHandle } from "@/components/GoogleLive";
import type { Json } from "@/integrations/supabase/types"; // Import Json type

type Mood = number | null;
type Message = {
  sender: "user" | "ai";
  content: string;
  audioUrl?: string; // Add audioUrl for AI responses
};

export default function VoiceSession() {
  const { user, isLoading: userLoading } = useAuthSession();
  const googleLiveRef = useRef<GoogleLiveHandle | null>(null);

  /* ------------ state ------------ */
  const [messages, setMessages] = useState<Message[]>([]);
  const [sessionStarted, setSessionStarted] = useState(false);
  const [sessionEnded, setSessionEnded] = useState(false);
  const [startedAt, setStartedAt] = useState<Date | null>(null);
  const [endedAt, setEndedAt] = useState<Date | null>(null);
  const [moodBefore, setMoodBefore] = useState<Mood>(null);
  const [moodAfter, setMoodAfter] = useState<Mood>(null);
  const [showMoodPrompt, setShowMoodPrompt] =
    useState<"before" | "after" | null>("before");
  const [summary, setSummary] = useState<string | null>(null);
  const [isGeneratingSummary, setIsGeneratingSummary] = useState(false);
  const [isListening, setIsListening] = useState(false);

  // User preferences for AI tone/gender and last session history
  const [aiTone, setAiTone] = useState<"therapist" | "friend" | "spiritual" | null>(null);
  const [initialVoiceHistory, setInitialVoiceHistory] = useState<Json>([]);

  useEffect(() => {
    async function loadInitialData() {
      if (user?.clarity_user_id) {
        const { data, error } = await fetchUserSessions(user.clarity_user_id);
        if (error) {
          console.error("Error loading user sessions for initial history:", error);
          toast.error("Failed to load past session data.");
        } else if (data) {
          setAiTone(data.userProfile?.ai_voice_tone || null);
          // Find the most recent voice session with history
          const lastVoiceSession = data.sessions.find(s => s.session_type === "voice" && s.conversation_history);
          if (lastVoiceSession && lastVoiceSession.conversation_history) {
            setInitialVoiceHistory(lastVoiceSession.conversation_history);
            // Initialize messages with the last session's history for continuity
            setMessages(lastVoiceSession.conversation_history as Message[]);
          } else {
            // If no previous voice history, start with the default AI greeting
            setMessages([{ sender: "ai", content: "Hello, I'm your Clarity Coach AI. What's on your mind today?" }]);
          }
        }
      }
    }
    if (!userLoading) {
      loadInitialData();
    }
  }, [user, userLoading]);

  /* ------------ persistence ------------ */
  async function saveSession(generatedSummary: string) {
    if (
      user?.clarity_user_id && sessionStarted && sessionEnded &&
      startedAt && endedAt &&
      moodBefore !== null && moodAfter !== null
    ) {
      await insertCoachingSession({
        type: "voice",
        startedAt, endedAt,
        moodBefore, moodAfter,
        summary: generatedSummary,
        clarityUserId: user.clarity_user_id,
        conversationHistory: messages, // Save the full conversation history
      });
      toast.success("Session saved successfully!");
    }
  }

  const generateSessionSummary = async () => {
    setIsGeneratingSummary(true);
    toast.loading("Generating session summary...", { id: "summary-toast" });
    try {
      const conversationHistoryForSummary = messages.map(msg => ({
        sender: msg.sender,
        content: msg.content
      }));

      const { data, error } = await supabase.functions.invoke('summarize-coaching-session', {
        body: { conversation_history: conversationHistoryForSummary, user_id: user?.id, session_id: null }, // Pass session_id as null for voice
      });

      if (error) {
        console.error("Error generating summary:", error);
        toast.error("Failed to generate summary. Please try again.", { id: "summary-toast" });
        setSummary("Summary generation failed.");
        return null;
      }

      if (data && (data as any).summary) {
        toast.success("Summary generated!", { id: "summary-toast" });
        setSummary((data as any).summary);
        return (data as any).summary;
      } else {
        toast.error("No summary returned from AI.", { id: "summary-toast" });
        setSummary("No summary generated.");
        return null;
      }
    } catch (err) {
      console.error("Unexpected error during summary generation:", err);
      toast.error("An unexpected error occurred during summary generation.", { id: "summary-toast" });
      setSummary("Summary generation failed.");
      return null;
    } finally {
      setIsGeneratingSummary(false);
    }
  };

  /* ------------ handlers ------------ */
  const handleStart = (score: number) => {
    setMoodBefore(score);
    setSessionStarted(true);
    setStartedAt(new Date());
    setShowMoodPrompt(null);
    setIsListening(true); // Start listening when session begins
  };

  const handleEnd = async (score: number) => {
    setMoodAfter(score);
    setSessionEnded(true);
    setEndedAt(new Date());
    setShowMoodPrompt(null);
    setIsListening(false); // Stop listening when session ends

    const generatedSummary = await generateSessionSummary();
    if (generatedSummary) {
      saveSession(generatedSummary);
    }
  };

  const handleAiTurn = (turn: { text?: string, audioUrl?: string }) => {
    if (turn.text) {
      setMessages((m) => [...m, { sender: "ai", content: turn.text, audioUrl: turn.audioUrl }]);
    }
  };

  const handleUserTurn = (turn: { text?: string }) => {
    if (turn.text) {
      setMessages((m) => [...m, { sender: "user", content: turn.text }]);
    }
  };

  if (userLoading) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center">
        <Loader2 className="animate-spin text-brand-brown h-8 w-8" />
        <p className="text-muted-foreground mt-4">Loading session data...</p>
      </div>
    );
  }

  /* ------------ UI ------------ */
  return (
    <div className="max-w-lg mx-auto pt-10 px-4">
      <Link to="/coaching" className="flex items-center text-brand-brown hover:text-brand-coral mb-4">
        <ArrowLeft className="h-4 w-4 mr-2" /> Back to Dashboard
      </Link>
      <h1 className="text-2xl font-bold mb-4">Voice Coaching</h1>

      <div className="flex justify-center mb-4">
        <SessionTimer
          startedAt={startedAt}
          running={sessionStarted && !sessionEnded}
          endedAt={endedAt}
        />
      </div>

      <div className="border rounded-lg bg-brand-clay p-2 mb-4 h-64 overflow-y-auto flex flex-col gap-2">
        {messages.map((m, i) => (
          <div
            key={i}
            className={`flex ${m.sender === "user" ? "justify-end" : "justify-start"}`}
          >
            {m.audioUrl ? (
              <div className="flex flex-col items-start max-w-[80%]">
                <span className="px-3 py-2 rounded-lg bg-brand-sand text-brand-brown">
                  {m.content}
                </span>
                <audio controls src={m.audioUrl} className="mt-1 w-full" />
              </div>
            ) : (
              <span
                className={`px-3 py-2 rounded-lg ${
                  m.sender === "user"
                    ? "bg-brand-rose text-brand-brown"
                    : "bg-brand-sand text-brand-brown"
                } max-w-[80%]`}
              >
                {m.content}
              </span>
            )}
          </div>
        ))}
        {/* GoogleLive component for real-time voice interaction */}
        {sessionStarted && !sessionEnded && (
          <GoogleLive
            ref={googleLiveRef}
            onAiTurn={handleAiTurn}
            onUserTurn={handleUserTurn}
            initialHistory={initialVoiceHistory} // Pass initial history
            aiTone={aiTone} // Pass AI tone
          />
        )}
        {sessionStarted && !sessionEnded && isListening && (
          <div className="text-center text-muted-foreground text-sm mt-4">
            AI is listening...
          </div>
        )}
      </div>

      {(!sessionStarted || sessionEnded) ? (
        <div className="flex flex-col gap-2">
          {!sessionStarted && (
            <button
              className="bg-brand-clay text-brand-brown font-bold px-5 py-2 rounded shadow"
              onClick={() => setShowMoodPrompt("before")}
            >Start Session</button>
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
              >Session Ended</button>
            </>
          )}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3">
          <p className="text-sm text-muted-foreground">Speak into your microphone to interact with your AI coach.</p>
          <button
            className="bg-brand-clay text-brand-brown font-semibold px-3 py-2 rounded shadow w-full mt-2"
            type="button"
            onClick={() => handleEnd(moodAfter || 5)}
          >End Session</button>
        </div>
      )}
      <MoodPrompt open={showMoodPrompt === "before"} beforeOrAfter="before" onSubmit={handleStart} />
      <MoodPrompt open={showMoodPrompt === "after"} beforeOrAfter="after" onSubmit={handleEnd} />
    </div>
  );
}