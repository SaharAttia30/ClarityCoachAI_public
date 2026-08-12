import React from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

type SummaryModalProps = {
  open: boolean;
  summary: string;
  onClose: () => void;
};

export default function SummaryModal({ open, summary, onClose }: SummaryModalProps) {
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md bg-brand-clay">
        <DialogHeader>
          <DialogTitle>Session Summary</DialogTitle>
        </DialogHeader>
        <div className="whitespace-pre-wrap text-sm">{summary}</div>
        <div className="flex gap-2 mt-4 justify-end">
          <Button variant="secondary" onClick={onClose} className="bg-brand-rose text-brand-brown hover:bg-brand-rose/80">Close</Button>
          <Button
            variant="outline"
            onClick={() => {
              navigator.clipboard.writeText(summary || "");
            }}
            className="border-brand-clay text-brand-brown hover:bg-brand-clay/10"
          >
            Copy
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}