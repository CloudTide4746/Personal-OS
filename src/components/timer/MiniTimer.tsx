import { useState, useEffect, useRef } from "react";
import { formatTime } from "../../lib/utils";

interface MiniTimerProps {
  seconds: number;
  running: boolean;
  onComplete?: () => void;
}

export function MiniTimer({ seconds: initialSeconds, running, onComplete }: MiniTimerProps) {
  const [remaining, setRemaining] = useState(initialSeconds);
  const startRef = useRef<number>(0);

  useEffect(() => {
    if (!running) {
      setRemaining(initialSeconds);
      return;
    }
    startRef.current = Date.now();
    const interval = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startRef.current) / 1000);
      const next = Math.max(0, initialSeconds - elapsed);
      setRemaining(next);
      if (next <= 0) {
        clearInterval(interval);
        onComplete?.();
      }
    }, 200);
    return () => clearInterval(interval);
  }, [running, initialSeconds]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <span className={`text-lg font-mono tabular-nums ${remaining <= 10 && running ? "text-warn font-semibold" : "text-muted"}`}>
      {formatTime(remaining)}
    </span>
  );
}
