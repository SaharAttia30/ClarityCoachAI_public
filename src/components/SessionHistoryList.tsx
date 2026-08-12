import React from "react";
import { Button } from "@/components/ui/button";
import SummaryModal from "@/components/SummaryModal";
import { downloadText } from "@/utils/downloadText";
import { CoachingSessionType } from "@/types/CoachingSession";

type CoachingSession = {
  id: string;
  type: CoachingSessionType;
  startedAt: string;
  endedAt?: string;
  summary?: string;
  moodBefore?: number;
  moodAfter?: number;
};

interface SessionHistoryListProps {
  sessions: CoachingSession[];
  onViewSummary: (session: CoachingSession) => void;
  viewSummary: { open: boolean; session?: CoachingSession };
  onCloseSummary: () => void;
}

export function SessionHistoryList({
  sessions,
  onViewSummary,
  viewSummary,
  onCloseSummary
}: SessionHistoryListProps) {
  return (
    <div className="bg-brand-clay rounded-lg shadow-md border border-border p-6"> {/* Added container styling */}
      <h2 className="text-xl font-bold mb-4 text-brand-brown">Past Sessions</h2> {/* Text color and bottom margin */}
      <ul className="divide-y divide-border"> {/* Changed divider color */}
        {sessions.length === 0 ? (
          <li className="py-6 text-center text-muted-foreground italic">No sessions found for selected filters.</li>
        ) : (
          sessions.map((s) => (
            <li 
              key={s.id} 
              className="py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 hover:bg-brand-rose/20 transition-colors px-2 -mx-2 rounded-md" // Added hover effect and padding
            >
              <div>
                <span className="inline-block font-semibold capitalize mr-2 text-brand-brown">{s.type} session</span>
                <span className="text-xs text-muted-foreground">{new Date(s.startedAt).toLocaleString()}</span>
              </div>
              <div className="text-sm text-muted mt-1 sm:mt-0 flex-1 sm:ml-4">{s.summary || <span className="italic text-gray-400">No summary</span>}</div>
              <div className="flex gap-1 text-xs text-muted-foreground mt-1 sm:mt-0">
                {typeof s.moodBefore === "number" && <span>Before: {s.moodBefore}</span>}
                {typeof s.moodAfter === "number" && <span>After: {s.moodAfter}</span>}
              </div>
              {s.summary && (
                <div className="flex gap-1 mt-2 sm:mt-0 sm:ml-4">
                  <Button variant="secondary" size="sm" onClick={() => onViewSummary(s)} className="bg-brand-clay text-brand-brown hover:bg-brand-clay/80">
                    View
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => downloadText(`summary-${s.id}.txt`, s.summary || "")} className="border-brand-clay text-brand-brown hover:bg-brand-clay/10">
                    Download
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={async () => {
                      await navigator.clipboard.writeText(s.summary || "");
                    }}
                    className="text-brand-brown hover:bg-brand-rose/20"
                  >
                    Copy
                  </Button>
                </div>
              )}
            </li>
          ))
        )}
      </ul>
      {/* Summary Modal */}
      <SummaryModal
        open={viewSummary.open}
        summary={viewSummary.session?.summary || ""}
        onClose={onCloseSummary}
      />
    </div>
  );
}

export default SessionHistoryList;