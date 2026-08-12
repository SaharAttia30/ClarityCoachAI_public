import { useState, useEffect } from "react";
import SessionTimer from "@/components/SessionTimer";
import MoodPrompt from "@/components/MoodPrompt";
import { useAuthSession } from "@/hooks/useAuthSession";
import { insertCoachingSession, fetchUserSessions } from "@/utils/sessions"; // Import fetchUserSessions
import GeminiChat from "@/components/GeminiChat";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import type { Json } from "@/integrations/supabase/types"; // Import Json type

type Mood = number | null;
type Message = { sender: "user" | "ai"; content: string }; // Define Message type

export default function ChatSession() {
  const { user, isLoading: userLoading } = useAuthSession();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [sessionStarted, setSessionStarted] = useState(false);
  const [sessionEnded, setSessionEnded] = useState(false);
  const [startedAt, setStartedAt] = useState<Date | null>(null);
  const [endedAt, setEndedAt] = useState<Date | null>(null);

  // Mood
  const [moodBefore, setMoodBefore] = useState<Mood>(null);
  const [moodAfter, setMoodAfter] = useState<Mood>(null);
  const [showMoodPrompt, setShowMoodPrompt] = useState<"before" | "after" | null>("before");

  // Session summary
  const [summary, setSummary] = useState<string | null>(null);
  const [isGeneratingSummary, setIsGeneratingSummary] = useState(false);

  // Gemini integration states
  const [latestUserMessage, setLatestUserMessage] = useState<string | null>(null);
  const [isSendingMessage, setIsSendingMessage] = useState(false);

  // User preferences for AI tone/gender and last session history
  const [aiTone, setAiTone] = useState<"therapist" | "friend" | "spiritual" | null>(null);
  const [initialChatHistory, setInitialChatHistory] = useState<Json>([]);

  useEffect(() => {
    async function loadInitialData() {
      if (user?.clarity_user_id) {
        const { data, error } = await fetchUserSessions(user.clarity_user_id);
        if (error) {
          console.error("Error loading user sessions for initial history:", error);
          toast.error("Failed to load past session data.");
        } else if (data) {
          setAiTone(data.userProfile?.ai_voice_tone || null);
          // Find the most recent chat session with history
          const lastChatSession = data.sessions.find(s => s.session_type === "chat" && s.conversation_history);
          if (lastChatSession && lastChatSession.conversation_history) {
            setInitialChatHistory(lastChatSession.conversation_history);
            // Initialize messages with the last session's history for continuity
            setMessages(lastChatSession.conversation_history as Message[]);
          } else {
            // If no previous chat history, start with the default AI greeting
            setMessages([{ sender: "ai", content: "Hi, I'm your ClarityCoach. What's on your mind today?" }]);
          }
        }
      }
    }
    if (!userLoading) {
      loadInitialData();
    }
  }, [user, userLoading]);

  // Save session to Supabase if ended & all relevant fields are present
  async function saveSession(generatedSummary: string) {
    if (
      user?.clarity_user_id &&
      sessionStarted && sessionEnded &&
      startedAt && endedAt &&
      moodBefore !== null && moodAfter !== null
    ) {
      await insertCoachingSession({
        type: "chat",
        startedAt,
        endedAt,
        moodBefore,
        moodAfter,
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
      const { data, error } = await supabase.functions.invoke('summarize-coaching-session', {
        body: { conversation_history: messages, user_id: user?.id, session_id: null }, // Pass session_id as null for chat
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

  // Session flow logic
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

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionStarted || sessionEnded || !input.trim() || isSendingMessage) return;

    const userMsg = input.trim();
    setMessages(prevMessages => [...prevMessages, { sender: "user", content: userMsg }]);
    setLatestUserMessage(userMsg); // Trigger Gemini response
    setInput("");
  };

  const handleNewAIMessage = (aiMessage: string) => {
    setMessages(prevMessages => [...prevMessages, { sender: "ai", content: aiMessage }]);
    setLatestUserMessage(null); // Reset latest user message after AI responds
  };

  const handleSendingStatusChange = (isSending: boolean) => {
    setIsSendingMessage(isSending);
  };

  if (userLoading) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center">
        <Loader2 className="animate-spin text-brand-brown h-8 w-8" />
        <p className="text-muted-foreground mt-4">Loading session data...</p>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto pt-10 px-4">
      <Link to="/coaching" className="flex items-center text-brand-brown hover:text-brand-coral mb-4">
        <ArrowLeft className="h-4 w-4 mr-2" /> Back to Dashboard
      </Link>
      <h1 className="text-2xl font-bold mb-4">Chat Coaching</h1>
      {/* Session Timer */}
      <div className="flex justify-center mb-4">
        <SessionTimer startedAt={startedAt} running={sessionStarted && !sessionEnded} endedAt={endedAt} />
      </div>

      <div className="border rounded-lg bg-brand-clay p-2 mb-4 h-80 overflow-y-auto flex flex-col gap-2">
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`flex ${m.sender === "user" ? "justify-end" : "justify-start"}`}
          >
            <span className={`px-3 py-2 rounded-xl
              ${m.sender === "user"
                ? "bg-brand-rose text-brand-brown max-w-[65%]"
                : "bg-brand-sand text-brand-brown max-w-[80%]"}
            `}>
              {m.content}
            </span>
          </div>
        ))}
        {isSendingMessage && (
          <div className="flex justify-start">
            <span className="px-3 py-2 rounded-xl bg-brand-sand text-brand-brown italic max-w-[80%]">
              AI is typing...
            </span>
          </div>
        )}
      </div>

      {/* Gemini Chat Component */}
      {sessionStarted && !sessionEnded && (
        <GeminiChat
          userMessage={latestUserMessage}
          onNewAIMessage={handleNewAIMessage}
          onSendingStatusChange={handleSendingStatusChange}
          initialHistory={initialChatHistory} // Pass initial history
          aiTone={aiTone} // Pass AI tone
        />
      )}

      {/* Controls */}
      {(!sessionStarted || sessionEnded) ? (
        <div className="flex flex-col gap-2">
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
        </div>
      ) : (
        <form onSubmit={handleSend} className="flex gap-2">
          <input
            value={input}
            onChange={e => setInput(e.target.value)}
            className="flex-1 border border-brand-coral rounded p-2"
            placeholder="Type your message..."
            disabled={sessionEnded || isSendingMessage}
          />
          <button
            className="bg-brand-clay text-brand-brown font-bold px-5 py-2 rounded shadow hover:bg-brand-rose/80 transition"
            type="submit"
            disabled={sessionEnded || isSendingMessage}
          >Send</button>
          <button
            className="bg-brand-clay text-brand-brown font-semibold px-3 py-2 rounded shadow hover:bg-brand-rose/80 transition"
            type="button"
            onClick={() => setShowMoodPrompt("after")}
          >
            End
          </button>
        </form>
      )}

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