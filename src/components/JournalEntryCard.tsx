import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Sparkles, Loader2, Download, Copy, Mic } from "lucide-react"; // Added Mic icon
import { downloadText } from "@/utils/downloadText";
import { toast } from "sonner";

interface JournalEntryCardProps {
  entry: {
    id: string;
    entry_text: string;
    created_at: string;
    ai_generated_summary?: string | null; // This will be the analysis content
    is_voice_entry?: boolean | null; // New prop
    voice_recording_url?: string | null; // New prop
  };
  onAnalyze: (entryId: string, entryText: string) => void;
  isAnalyzing: boolean;
}

export default function JournalEntryCard({ entry, onAnalyze, isAnalyzing }: JournalEntryCardProps) {
  const formattedDate = new Date(entry.created_at).toLocaleString();

  const handleDownload = () => {
    const content = `Journal Entry (${formattedDate}):\n\n${entry.entry_text}\n\n${entry.ai_generated_summary ? `AI Analysis:\n${entry.ai_generated_summary}` : ''}`;
    downloadText(`journal-entry-${entry.id}.txt`, content);
    toast.success("Journal entry downloaded!");
  };

  const handleCopy = () => {
    const content = `Journal Entry (${formattedDate}):\n\n${entry.entry_text}\n\n${entry.ai_generated_summary ? `AI Analysis:\n${entry.ai_generated_summary}` : ''}`;
    navigator.clipboard.writeText(content);
    toast.success("Journal entry copied to clipboard!");
  };

  return (
    <Card className={`bg-white border-border shadow-sm ${entry.is_voice_entry ? "border-brand-coral" : ""}`}>
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-semibold text-brand-brown flex justify-between items-center">
          {entry.is_voice_entry && <Mic className="h-4 w-4 mr-2 text-brand-coral" />}
          Journal Entry on {formattedDate}
          <div className="flex gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleCopy}
              className="text-brand-brown hover:bg-brand-rose/20 p-1 h-auto"
              title="Copy to clipboard"
            >
              <Copy className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleDownload}
              className="text-brand-brown hover:bg-brand-rose/20 p-1 h-auto"
              title="Download"
            >
              <Download className="h-4 w-4" />
            </Button>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {entry.voice_recording_url && (
          <div className="mb-4">
            <audio controls src={entry.voice_recording_url} className="w-full" />
            <p className="text-xs text-muted-foreground mt-1">Voice recording</p>
          </div>
        )}
        <p className="text-sm text-muted-foreground mb-4 whitespace-pre-wrap">{entry.entry_text}</p>

        {entry.ai_generated_summary ? (
          <div className="mt-4 p-3 bg-brand-sand rounded-md border border-border">
            <h4 className="font-semibold text-brand-brown text-sm mb-2 flex items-center gap-1">
              <Sparkles className="h-4 w-4 text-brand-coral" /> AI Analysis:
            </h4>
            <p className="text-sm text-brand-brown whitespace-pre-wrap">{entry.ai_generated_summary}</p>
          </div>
        ) : (
          <Button
            onClick={() => onAnalyze(entry.id, entry.entry_text)}
            disabled={isAnalyzing}
            className="mt-4 w-full bg-brand-clay text-brand-brown hover:bg-brand-rose/80 transition"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="animate-spin mr-2 h-4 w-4" /> Analyzing...
              </>
            ) : (
              <>
                <Sparkles className="mr-2 h-4 w-4" /> Get AI Analysis
              </>
            )}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}