import React, { useEffect, useRef, useState } from "react";

type SessionTimerProps = {
  startedAt: Date | null;
  endedAt?: Date | null;
  running: boolean;
  onEnd?: (durationSeconds: number) => void;
};

function pad(n: number) {
  return n.toString().padStart(2, "0");
}

export default function SessionTimer({
  startedAt,
  endedAt,
  running,
  onEnd,
}: SessionTimerProps) {
  const [elapsed, setElapsed] = useState(0);
  const interval = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (startedAt) {
      if (endedAt) {
        // Show total time
        setElapsed(Math.floor((endedAt.getTime() - startedAt.getTime()) / 1000));
      } else if (running) {
        setElapsed(Math.floor((Date.now() - startedAt.getTime()) / 1000));
        interval.current = setInterval(() => {
          setElapsed(Math.floor((Date.now() - startedAt.getTime()) / 1000));
        }, 1000);
      }
    }
    return () => {
      if (interval.current) clearInterval(interval.current);
    };
  }, [startedAt, endedAt, running]);

  useEffect(() => {
    if (!running && !!onEnd && startedAt && endedAt) {
      const total = Math.floor((endedAt.getTime() - startedAt.getTime()) / 1000);
      onEnd(total);
    }
  }, [running, onEnd, startedAt, endedAt]);

  const min = Math.floor(elapsed / 60);
  const sec = elapsed % 60;
  return (
    <span className="inline-block bg-brand-brown text-white px-4 py-2 rounded font-medium text-lg">
      Timer: {pad(min)}:{pad(sec)}
    </span>
  );
}