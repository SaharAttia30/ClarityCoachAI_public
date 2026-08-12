import React, {
  useEffect,
  useState,
  useRef,
  useImperativeHandle,
  forwardRef,
} from 'react';
import {
  GoogleGenAI,
  LiveServerMessage,
  Modality,
  MediaResolution,
} from '@google/genai';
import type { Json } from "@/integrations/supabase/types"; // Import Json type

export type GoogleLiveHandle = {
  /** push a user turn into the live session */
  sendTurn(text: string): void;
  sendAudio(b64: string, mime: string): void;
  };

interface GoogleLiveProps {
  onAiTurn?: (turn: {text?: string, audioUrl?: string}) => void;
  onUserTurn?: (turn: {text?: string}) => void; // New prop for user's transcribed text
  initialHistory?: Json; // New prop for long-term memory
  aiTone?: "therapist" | "friend" | "spiritual" | null; // New prop for adaptive style
}

// Using the environment variable for the API key
const API_KEY = import.meta.env.VITE_APP_GEMINI_API_KEY;

const GoogleLive = forwardRef<GoogleLiveHandle, GoogleLiveProps>(
  ({ onAiTurn, onUserTurn, initialHistory, aiTone }, ref) => {
    
    const [clips, setClips] = useState<string[]>([]);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const sessionRef = useRef<any>(null);
    const readyRef = useRef(false);
    const pendingTurns = useRef<string[]>([]);
    const chunkRef = useRef<string[]>([]);
    const mimeRef = useRef<string>('');

    /** expose sendTurn() to the parent */
    useImperativeHandle(ref, () => ({
      sendTurn: (text: string) => {
        if (readyRef.current && sessionRef.current) {
          sessionRef.current.sendClientContent({ turns: [text] });
        } else {
          pendingTurns.current.push(text);
        }
      },
      sendAudio: (b64: string, mime: string) => {

        if (!b64) return;
        if (!sessionRef.current) return;

        sessionRef.current.sendClientContent({
          turns: [
            {
              inlineData: { data: b64, mimeType: mime },
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            } as any,
          ],
        });
      },
    }));
    
    /* connect once on mount */
    useEffect(() => {
      if (!API_KEY) {
        console.error("APP_GEMINI_API_KEY is not set. Please set the VITE_APP_GEMINI_API_KEY environment variable.");
        return;
      }
      const ai = new GoogleGenAI({
        apiKey: API_KEY,
      });

      async function init() {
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

        sessionRef.current = await ai.live.connect({
          model: 'models/gemini-2.0-flash-live-001',
          callbacks: {
            onmessage: handleMessage,
            onerror: console.error,
          },
          config: {
            responseModalities: [Modality.AUDIO],
            mediaResolution: MediaResolution.MEDIA_RESOLUTION_MEDIUM,
            speechConfig: {
              languageCode: 'en-US',
              voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Puck' } }, // This is for ASR, not AI voice output
            },
          },
          history: history, // Pass the constructed history here
        });

        readyRef.current = true;
        // flush any queued user turns
        pendingTurns.current.forEach((t) =>
          sessionRef.current!.sendClientContent({ turns: [t] }),
        );
        pendingTurns.current = [];
      }

      init();
      return () => sessionRef.current?.close();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [aiTone, initialHistory]); // Re-run if tone or initial history changes

    /* handle every server message */
    function handleMessage(msg: LiveServerMessage) {
      // Handle AI turn (server content)
      const aiPart = msg.serverContent?.modelTurn?.parts?.[0];
      if (aiPart?.inlineData) {
        if (chunkRef.current.length === 0) {
          mimeRef.current = aiPart.inlineData.mimeType ?? '';
        }
        chunkRef.current.push(aiPart.inlineData.data ?? '');
      }

      // Detect end of AI turn
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const anySC: any = msg.serverContent;
      const done = anySC?.turnComplete || anySC?.modelTurn?.turnComplete;

      if (done && chunkRef.current.length) {
        const wav = buildWav(chunkRef.current, mimeRef.current);
        const url = URL.createObjectURL(new Blob([wav], { type: 'audio/wav' }));
        setClips([url]);
         if (onAiTurn) {
          const text = anySC?.modelTurn?.parts?.find(p => p.text)?.text ?? '';
          onAiTurn({ text, audioUrl: url });
        }
        chunkRef.current = [];
        mimeRef.current = '';
      }
      // if (aiPart?.text && onAiTurn && !done) {
      //   // This part is optional but good for user experience. 
      //   // We will handle the final text display in VoiceSession.tsx
      // }

      // Handle User turn (client content - ASR result)
      const userPart = msg.clientContent?.userTurn?.parts?.[0];
      if (userPart?.text && onUserTurn) {
        onUserTurn({ text: userPart.text });
      }
    }

    /* helpers */
    function buildWav(chunks: string[], mime: string): ArrayBuffer {
      const rate = parseInt(/rate=(\d+)/.exec(mime)?.[1] ?? '24000', 10);
      const pcm = chunks.flatMap((b64) =>
        Array.from(atob(b64), (c) => c.charCodeAt(0)),
      );
      const header = wavHeader(pcm.length, rate);
      const wav = new Uint8Array(header.byteLength + pcm.length);
      wav.set(new Uint8Array(header), 0);
      wav.set(pcm, header.byteLength);
      return wav.buffer;
    }

    function wavHeader(dataLen: number, sampleRate: number) {
      const numCh = 1;
      const bits = 16;
      const blockAlign = (numCh * bits) >> 3;
      const byteRate = sampleRate * blockAlign;
      const buf = new ArrayBuffer(44);
      const v = new DataView(buf);
      const w = (o: number, s: string) =>
        [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
      w(0, 'RIFF');
      v.setUint32(4, 36 + dataLen, true);
      w(8, 'WAVE');
      w(12, 'fmt ');
      v.setUint32(16, 16, true);
      v.setUint16(20, 1, true);
      v.setUint16(22, numCh, true);
      v.setUint32(24, sampleRate, true);
      v.setUint32(28, byteRate, true);
      v.setUint16(32, blockAlign, true);
      v.setUint16(34, bits, true);
      w(36, 'data');
      v.setUint32(40, dataLen, true);
      return buf;
    }

    /* ui */
    return null;
  },
);

export default GoogleLive;