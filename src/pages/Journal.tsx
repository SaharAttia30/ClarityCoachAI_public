import React, { useState, useEffect } from "react";
import Navbar from "@/components/Navbar";
import { useAuthSession } from "@/hooks/useAuthSession";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Loader2, BookOpen, Sparkles, Mic } from "lucide-react"; // Added Mic icon
import { fetchJournalEntries, insertJournalEntry } from "@/utils/journal";
import JournalEntryCard from "@/components/JournalEntryCard";
import { supabase } from "@/integrations/supabase/client";
import AudioRecorder from "@/components/AudioRecorder"; // Import AudioRecorder

export default function Journal() {
  const { user, isLoading: userLoading } = useAuthSession();
  const [newEntryContent, setNewEntryContent] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [entries, setEntries] = useState<any[]>([]); // State to hold journal entries
  const [loadingEntries, setLoadingEntries] = useState(true);
  const [recordedAudioBlob, setRecordedAudioBlob] = useState<Blob | null>(null);
  const [recordedAudioUrl, setRecordedAudioUrl] = useState<string | null>(null);
  const [entryType, setEntryType] = useState<"text" | "voice">("text"); // New state for entry type

  // Fetch journal entries on component mount or user change
  useEffect(() => {
    async function loadEntries() {
      if (!user?.clarity_user_id) { // Use clarity_user_id
        setLoadingEntries(false);
        return;
      }
      setLoadingEntries(true);
      const { data, error } = await fetchJournalEntries(user.clarity_user_id); // Use clarity_user_id
      if (error) {
        console.error("Error fetching journal entries:", error);
        toast.error("Failed to load journal entries.");
      } else {
        setEntries(data || []);
      }
      setLoadingEntries(false);
    }
    loadEntries();
  }, [user?.clarity_user_id]); // Depend on clarity_user_id

  const handleRecordingComplete = (blob: Blob, url: string) => {
    setRecordedAudioBlob(blob);
    setRecordedAudioUrl(url);
    setNewEntryContent(""); // Clear text content if voice is recorded
    setEntryType("voice");
  };

  const handleClearRecording = () => {
    setRecordedAudioBlob(null);
    setRecordedAudioUrl(null);
    setEntryType("text"); // Revert to text entry
  };

  const handleSaveEntry = async () => {
    if (!user?.clarity_user_id) return; // Use clarity_user_id

    setIsSaving(true);
    let data, error;

    if (entryType === "text") {
      if (!newEntryContent.trim()) {
        toast.info("Journal entry cannot be empty.");
        setIsSaving(false);
        return;
      }
      ({ data, error } = await insertJournalEntry(user.clarity_user_id, newEntryContent.trim(), false, null)); // Use clarity_user_id
    } else { // entryType === "voice"
      if (!recordedAudioBlob || !recordedAudioUrl) {
        toast.info("No voice recording found.");
        setIsSaving(false);
        return;
      }

      toast.loading("Transcribing voice note...", { id: "transcription-toast" });
      try {
        const reader = new FileReader();
        reader.readAsDataURL(recordedAudioBlob);
        reader.onloadend = async () => {
          const base64Audio = (reader.result as string).split(',')[1]; // Get base64 part

          const { data: transcriptionData, error: transcriptionError } = await supabase.functions.invoke('transcribe-audio-entry', {
            body: {
              audio_base64: base64Audio,
              mime_type: recordedAudioBlob.type,
              user_id: user.id, // Use user.id (auth.users.id) for edge function
            },
          });

          if (transcriptionError) {
            console.error("Error transcribing audio:", transcriptionError);
            toast.error("Failed to transcribe voice note.", { id: "transcription-toast" });
            setIsSaving(false);
            return;
          }

          const transcribedText = (transcriptionData as any).transcribed_text;
          if (!transcribedText) {
            toast.error("Transcription returned empty.", { id: "transcription-toast" });
            setIsSaving(false);
            return;
          }
          toast.success("Voice note transcribed!", { id: "transcription-toast" });

          // Now save the entry with transcribed text and audio URL
          ({ data, error } = await insertJournalEntry(user.clarity_user_id, transcribedText, true, recordedAudioUrl)); // Use clarity_user_id

          if (error) {
            console.error("Error saving voice journal entry:", error);
            toast.error("Failed to save voice entry.");
          } else {
            toast.success("Voice entry saved!");
            setNewEntryContent("");
            handleClearRecording(); // Clear recording states
            setEntries(prev => [{ ...data, analysis: null, ai_generated_summary: null }, ...prev]);
          }
          setIsSaving(false);
        };
      } catch (err) {
        console.error("Error processing audio for transcription:", err);
        toast.error("An error occurred during audio processing.");
        setIsSaving(false);
      }
      return; // Exit early as saving is handled within FileReader onloadend
    }

    if (error) {
      console.error("Error saving journal entry:", error);
      toast.error("Failed to save entry.");
    } else {
      toast.success("Entry saved!");
      setNewEntryContent("");
      setEntries(prev => [{ ...data, analysis: null, ai_generated_summary: null }, ...prev]);
    }
    setIsSaving(false);
  };

  const handleAnalyzeEntry = async (entryId: string, entryText: string) => {
    if (!user?.id) return; // Use user.id (auth.users.id) for edge function

    setIsAnalyzing(true);
    toast.loading("Analyzing your entry...", { id: "analysis-toast" });

    try {
      const { data, error } = await supabase.functions.invoke('analyze-journal-entry', {
        body: { entry_id: entryId, entry_text: entryText, user_id: user.id }, // Use user.id (auth.users.id) for edge function
      });

      if (error) {
        console.error("Error invoking AI analysis:", error);
        toast.error("Failed to analyze entry.", { id: "analysis-toast" });
        return;
      }

      if (data && (data as any).analysis_content) {
        toast.success("Analysis complete!", { id: "analysis-toast" });
        // Update the specific entry with the analysis
        setEntries(prev => prev.map(entry =>
          entry.id === entryId ? { ...entry, ai_generated_summary: (data as any).analysis_content } : entry
        ));
      } else {
        toast.error("No analysis returned.", { id: "analysis-toast" });
      }
    } catch (err) {
      console.error("Unexpected error during AI analysis:", err);
      toast.error("An unexpected error occurred during analysis.", { id: "analysis-toast" });
    } finally {
      setIsAnalyzing(false);
    }
  };

  if (userLoading) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center">
        <Loader2 className="animate-spin text-brand-brown h-8 w-8" />
        <p className="text-muted-foreground mt-4">Loading journal...</p>
      </div>
    );
  }

  if (!user || !user.clarity_user_id) { // Also check for clarity_user_id
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center text-center p-4">
        <h1 className="text-2xl font-bold text-brand-brown mb-4">Access Denied</h1>
        <p className="text-muted-foreground mb-6">Please log in to access your journal.</p>
        <Button onClick={() => window.location.href = "/auth?mode=login"} className="bg-brand-clay text-brand-brown hover:bg-brand-rose/80">
          Go to Login
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-muted flex flex-col">
      <Navbar />
      <div className="max-w-2xl mx-auto py-12 px-4 flex-1">
        <h1 className="text-3xl font-bold mb-8 text-center text-brand-brown flex items-center justify-center gap-3">
          <BookOpen className="h-8 w-8 text-brand-coral" /> Your Clarity Journal
        </h1>

        {/* New Entry Section */}
        <div className="bg-brand-clay rounded-lg shadow-md border border-border p-6 mb-8">
          <h2 className="text-xl font-bold mb-4 text-brand-brown">Create a New Entry</h2>
          
          <div className="flex gap-2 mb-4">
            <Button
              variant={entryType === "text" ? "default" : "outline"}
              onClick={() => {
                setEntryType("text");
                handleClearRecording(); // Clear voice recording if switching to text
              }}
              className={entryType === "text" ? "bg-brand-coral text-white hover:bg-brand-coral/90" : "border-brand-clay text-brand-brown hover:bg-brand-clay/10"}
              disabled={isSaving}
            >
              <BookOpen className="mr-2 h-4 w-4" /> Text Entry
            </Button>
            <Button
              variant={entryType === "voice" ? "default" : "outline"}
              onClick={() => setEntryType("voice")}
              className={entryType === "voice" ? "bg-brand-coral text-white hover:bg-brand-coral/90" : "border-brand-clay text-brand-brown hover:bg-brand-clay/10"}
              disabled={isSaving}
            >
              <Mic className="mr-2 h-4 w-4" /> Voice Note
            </Button>
          </div>

          {entryType === "text" ? (
            <Textarea
              placeholder="What's on your mind today? Describe your feelings, thoughts, or any experiences you want to reflect on."
              value={newEntryContent}
              onChange={(e) => setNewEntryContent(e.target.value)}
              rows={6}
              className="bg-white text-brand-brown border-border focus:border-brand-coral"
              disabled={isSaving}
            />
          ) : (
            <AudioRecorder
              onRecordingComplete={handleRecordingComplete}
              onClearRecording={handleClearRecording}
              isSaving={isSaving}
            />
          )}
          
          <Button
            onClick={handleSaveEntry}
            disabled={isSaving || (entryType === "text" && !newEntryContent.trim()) || (entryType === "voice" && !recordedAudioBlob)}
            className="mt-4 w-full bg-brand-coral text-white hover:bg-brand-coral/90 transition"
          >
            {isSaving ? (
              <>
                <Loader2 className="animate-spin mr-2 h-4 w-4" /> Saving...
              </>
            ) : (
              "Save Entry"
            )}
          </Button>
        </div>

        {/* Past Entries Section */}
        <div className="bg-brand-clay rounded-lg shadow-md border border-border p-6">
          <h2 className="text-xl font-bold mb-4 text-brand-brown">Past Entries</h2>
          {loadingEntries ? (
            <div className="text-center py-8">
              <Loader2 className="animate-spin text-brand-brown h-6 w-6 mx-auto" />
              <p className="text-muted-foreground mt-2">Loading your past entries...</p>
            </div>
          ) : entries.length === 0 ? (
            <p className="text-center text-muted-foreground italic py-8">No journal entries yet. Start by writing one above!</p>
          ) : (
            <div className="space-y-6">
              {entries.map((entry) => (
                <JournalEntryCard
                  key={entry.id}
                  entry={entry}
                  onAnalyze={handleAnalyzeEntry}
                  isAnalyzing={isAnalyzing}
                />
              ))}
            </div>
          )}
        </div>
      </div>
      <footer className="w-full py-7 text-center mt-auto bg-surface text-muted text-sm opacity-80">
        &copy; {new Date().getFullYear()} ClarityCoachAI. All rights reserved.
      </footer>
    </div>
  );
}