import { CoachingSessionType } from "@/types/CoachingSession";
import { Button } from "@/components/ui/button";

type Props = {
  filterType: CoachingSessionType | "all";
  setFilterType: (t: CoachingSessionType | "all") => void;
  dateRange: { start: Date | null; end: Date | null };
  setDateRange: (r: { start: Date | null; end: Date | null }) => void;
};

export default function SessionFilterBar({ filterType, setFilterType, dateRange, setDateRange }: Props) {
  return (
    <div className="flex flex-wrap gap-3 mb-8 items-center"> {/* Adjusted gap and bottom margin */}
      <span className="font-medium text-sm text-brand-brown">Filter:</span>
      <select
        value={filterType}
        onChange={e => setFilterType(e.target.value as CoachingSessionType | "all")}
        className="px-3 py-2 rounded-md border border-border bg-white text-brand-brown focus:outline-none focus:ring-1 focus:ring-brand-coral"
      >
        <option value="all">All Types</option>
        <option value="chat">Chat</option>
        <option value="voice">Voice</option>
        <option value="video">Video</option>
      </select>
      <span className="mx-1 text-xs text-muted-foreground">Date range:</span>
      <input
        type="date"
        value={dateRange.start ? dateRange.start.toISOString().substring(0, 10) : ""}
        onChange={e => setDateRange({ ...dateRange, start: e.target.value ? new Date(e.target.value) : null })}
        className="px-3 py-2 rounded-md border border-border bg-white text-brand-brown focus:outline-none focus:ring-1 focus:ring-brand-coral"
      />
      <span className="text-xs text-muted-foreground">to</span>
      <input
        type="date"
        value={dateRange.end ? dateRange.end.toISOString().substring(0, 10) : ""}
        onChange={e => setDateRange({ ...dateRange, end: e.target.value ? new Date(e.target.value) : null })}
        className="px-3 py-2 rounded-md border border-border bg-white text-brand-brown focus:outline-none focus:ring-1 focus:ring-brand-coral"
      />
      {(dateRange.start || dateRange.end) && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setDateRange({ start: null, end: null })}
          className="text-brand-brown hover:bg-brand-rose/20"
        >
          Clear Dates
        </Button>
      )}
    </div>
  );
}