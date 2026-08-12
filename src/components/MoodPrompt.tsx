import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

type MoodPromptProps = {
  open: boolean;
  onSubmit: (score: number) => void;
  beforeOrAfter: "before" | "after";
};

export default function MoodPrompt({ open, onSubmit, beforeOrAfter }: MoodPromptProps) {
  const [score, setScore] = useState(5);

  return (
    <Dialog open={open}>
      <DialogContent className="max-w-xs">
        <DialogHeader>
          <DialogTitle>
            {beforeOrAfter === "before"
              ? "How do you feel before the session?"
              : "How do you feel after the session?"}
          </DialogTitle>
        </DialogHeader>
        <div className="flex flex-col items-center gap-3 py-2">
          <input
            type="range"
            min="1"
            max="10"
            value={score}
            onChange={e => setScore(Number(e.target.value))}
            className="w-full"
          />
          <div className="text-lg font-bold">{score}</div>
          <Button onClick={() => onSubmit(score)} className="w-full mt-2 bg-brand-clay text-brand-brown">
            Confirm
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}