import React from "react";
import { MessageSquare, Mic, Video } from "lucide-react"; // Import Lucide icons

interface SessionLaunchGridProps {
  onLaunch: (type: "chat" | "voice" | "video") => void;
}

export default function SessionLaunchGrid({ onLaunch }: SessionLaunchGridProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-8">
      <button 
        onClick={() => onLaunch("chat")}
        className="rounded-xl border border-border p-6 flex flex-col items-center shadow-md hover:shadow-lg transition-all bg-brand-clay hover:scale-[1.02]"
      >
        <MessageSquare className="w-12 h-12 mb-2 text-brand-coral" />
        <span className="font-semibold text-brand-brown">Chat Coaching</span>
      </button>
      <button 
        onClick={() => onLaunch("voice")}
        className="rounded-xl border border-border p-6 flex flex-col items-center shadow-md hover:shadow-lg transition-all bg-brand-clay hover:scale-[1.02]"
      >
        <Mic className="w-12 h-12 mb-2 text-brand-coral" />
        <span className="font-semibold text-brand-brown">Voice Coaching</span>
      </button>
      <button
        onClick={() => onLaunch("video")}
        disabled={true} // Make the button unclickable
        className="relative rounded-xl border border-border p-6 flex flex-col items-center shadow-md bg-brand-clay opacity-60 cursor-not-allowed" // Added opacity and cursor
      >
        <div className="absolute inset-0 flex items-center justify-center bg-black/50 text-white font-bold text-lg rounded-xl z-10 pointer-events-none">
          Coming Soon
        </div>
        <Video className="w-12 h-12 mb-2 text-brand-coral" />
        <span className="font-semibold text-brand-brown">Video Coaching</span>
      </button>
    </div>
  );
}