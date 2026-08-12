import React, { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Mic, Square, Play, Pause, Loader2, XCircle } from "lucide-react";
import { toast } from "sonner";

interface AudioRecorderProps {
  onRecordingComplete: (audioBlob: Blob, audioUrl: string) => void;
  onClearRecording: () => void;
  isSaving: boolean;
}

export default function AudioRecorder({ onRecordingComplete, onClearRecording, isSaving }: AudioRecorderProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream);
      audioChunksRef.current = [];

      mediaRecorderRef.current.ondataavailable = (event) => {
        audioChunksRef.current.push(event.data);
      };

      mediaRecorderRef.current.onstop = () => {
        const mimeType = mediaRecorderRef.current?.mimeType || "audio/webm";
        const blob = new Blob(audioChunksRef.current, { type: mimeType });
        const url = URL.createObjectURL(blob);
        setAudioBlob(blob);
        setAudioUrl(url);
        onRecordingComplete(blob, url);
        // Stop all tracks to release microphone
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorderRef.current.start();
      setIsRecording(true);
      toast.info("Recording started...", { id: "audio-record-toast" });
    } catch (err) {
      console.error("Error accessing microphone:", err);
      toast.error("Failed to access microphone. Please check permissions.", { id: "audio-record-toast" });
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      toast.success("Recording stopped.", { id: "audio-record-toast" });
    }
  };

  const clearRecording = () => {
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
    }
    setAudioBlob(null);
    setAudioUrl(null);
    setIsPlaying(false);
    if (audioPlayerRef.current) {
      audioPlayerRef.current.pause();
      audioPlayerRef.current.currentTime = 0;
    }
    onClearRecording();
  };

  const togglePlayPause = () => {
    if (audioPlayerRef.current) {
      if (isPlaying) {
        audioPlayerRef.current.pause();
      } else {
        audioPlayerRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const handleAudioEnded = () => {
    setIsPlaying(false);
  };

  return (
    <div className="flex flex-col items-center gap-3 p-4 bg-white rounded-md border border-border shadow-sm">
      {!audioUrl ? (
        <Button
          onClick={isRecording ? stopRecording : startRecording}
          disabled={isSaving}
          className={`w-full py-3 text-lg font-semibold transition ${
            isRecording ? "bg-red-500 hover:bg-red-600 text-white" : "bg-brand-coral text-white hover:bg-brand-coral/90"
          }`}
        >
          {isRecording ? (
            <>
              <Square className="mr-2 h-5 w-5" /> Stop Recording
            </>
          ) : (
            <>
              <Mic className="mr-2 h-5 w-5" /> Start Voice Note
            </>
          )}
        </Button>
      ) : (
        <div className="w-full flex flex-col items-center gap-3">
          <audio ref={audioPlayerRef} src={audioUrl} onEnded={handleAudioEnded} className="w-full" />
          <div className="flex gap-2 w-full">
            <Button
              onClick={togglePlayPause}
              disabled={isSaving}
              className="flex-1 bg-brand-clay text-brand-brown hover:bg-brand-rose/80"
            >
              {isPlaying ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
            </Button>
            <Button
              onClick={clearRecording}
              disabled={isSaving}
              variant="outline"
              className="flex-1 border-brand-clay text-brand-brown hover:bg-brand-clay/10"
            >
              <XCircle className="mr-2 h-5 w-5" /> Clear
            </Button>
          </div>
        </div>
      )}
      {isSaving && (
        <div className="flex items-center text-muted-foreground text-sm">
          <Loader2 className="animate-spin mr-2 h-4 w-4" /> Saving voice note...
        </div>
      )}
    </div>
  );
}