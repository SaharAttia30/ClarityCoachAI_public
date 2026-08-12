import { GoogleGenAI } from "@google/genai";
import { useEffect, useRef } from "react";
import type { Json } from "@/integrations/supabase/types"; // Import Json type

interface GeminiChatProps {
  userMessage: string | null; // The latest message from the user
  onNewAIMessage: (message: string) => void;
  onSendingStatusChange: (isSending: boolean) => void;
  initialHistory?: Json; // New prop for long-term memory
  aiTone?: "therapist" | "friend" | "spiritual" | null; // New prop for adaptive style
}

// Using the environment variable for the API key
const API_KEY = import.meta.env.VITE_APP_GEMINI_API_KEY;

const GeminiChat: React.FC<GeminiChatProps> = ({ userMessage, onNewAIMessage, onSendingStatusChange, initialHistory, aiTone }) => {
  const chatSessionRef = useRef<any | null>(null); // Stores the chat session

  useEffect(() => {
    if (!API_KEY) {
      console.error("APP_GEMINI_API_KEY is not set. Please set the VITE_APP_GEMINI_API_KEY environment variable.");
      onNewAIMessage("Error: AI service not configured. Please contact support.");
      return;
    }
    const genAI = new GoogleGenAI(API_KEY);
    const model = genAI.getGenerativeModel({ model: "models/gemini-2.0-flash-001" });

    // Construct initial history for the AI, including a system message for tone
    const history: { role: string; parts: { text: string }[] }[] = [];

    let initialGreeting = "Hello, I'm your ClarityCoach. What's on your mind today?";
    if (aiTone === "therapist") {
      initialGreeting = "Hello, I'm your ClarityCoach. I'm here to provide a supportive and reflective space for you. What's on your mind today?";
    } else if (aiTone === "friend") {
      initialGreeting = "Hey there! I'm your ClarityCoach. What's up? How can I help you today?";
    } else if (aiTone === "spiritual") {
      initialGreeting = "Greetings. I am your ClarityCoach. What insights are you seeking today on your journey?";
    }

    // Add a system instruction for the AI's persona based on tone
    const systemInstruction = `You are an AI coaching assistant named ClarityCoach. Your primary goal is to provide empathetic, supportive, and non-judgmental guidance. Your responses should be concise and helpful. Your current coaching tone is set to '${aiTone || "neutral"}'. Please adapt your language and approach to match this tone.`;

    history.push({ role: "user", parts: [{ text: systemInstruction }] });
    history.push({ role: "model", parts: [{ text: initialGreeting }] });


    // Append previous session history if provided
    if (initialHistory && Array.isArray(initialHistory)) {
      // Filter out any system messages from previous history if they conflict with the new one
      const filteredInitialHistory = (initialHistory as any[]).filter(
        (msg) => !(msg.role === "user" && msg.parts?.[0]?.text?.includes("Your current coaching tone is set to"))
      );
      history.push(...filteredInitialHistory);
    }

    chatSessionRef.current = model.startChat({
      history: history,
      generationConfig: {
        maxOutputTokens: 200, // Limit output length for chat responses
      },
    });
  }, [aiTone, initialHistory]); // Re-run if tone or initial history changes

  useEffect(() => {
    const sendMessageToGemini = async (message: string) => {
      if (!chatSessionRef.current || !API_KEY) return;

      onSendingStatusChange(true);
      try {
        const result = await chatSessionRef.current.sendMessage(message);
        const response = await result.response;
        const text = response.text();
        if (text) {
          onNewAIMessage(text);
        }
      } catch (error) {
        console.error("Error sending message to Gemini:", error);
        onNewAIMessage("I'm sorry, I encountered an error. Please try again.");
      } finally {
        onSendingStatusChange(false);
      }
    };

    if (userMessage) {
      sendMessageToGemini(userMessage);
    }
  }, [userMessage, onNewAIMessage, onSendingStatusChange]);

  return null; // This component doesn't render anything directly
};

export default GeminiChat;