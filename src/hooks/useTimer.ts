import { useState, useEffect, useRef, useCallback } from "react";

/**
 * Generic countdown timer using Date.now() delta calculation.
 * Immune to browser tab throttling and survives page navigation
 * via sessionStorage backup.
 */
export function useTimer(key: string, initialSeconds: number) {
  const storageKey = `timer_${key}`;

  const [seconds, setSeconds] = useState(() => {
    const saved = sessionStorage.getItem(storageKey);
    if (saved) {
      try {
        const { startTime, initialSecs } = JSON.parse(saved);
        const elapsed = Math.floor((Date.now() - startTime) / 1000);
        return Math.max(0, initialSecs - elapsed);
      } catch {
        return initialSeconds;
      }
    }
    return initialSeconds;
  });

  const [running, setRunning] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef<number>(0);

  const tick = useCallback(() => {
    const elapsed = Math.floor((Date.now() - startTimeRef.current) / 1000);
    setSeconds(Math.max(0, initialSeconds - elapsed));
  }, [initialSeconds]);

  useEffect(() => {
    if (!running) return;

    startTimeRef.current = Date.now() - (initialSeconds - seconds) * 1000;
    sessionStorage.setItem(storageKey, JSON.stringify({ startTime: startTimeRef.current, initialSeconds }));

    intervalRef.current = setInterval(tick, 200);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [running]); // eslint-disable-line react-hooks/exhaustive-deps

  const start = useCallback(() => setRunning(true), []);
  const pause = useCallback(() => {
    setRunning(false);
    if (intervalRef.current) clearInterval(intervalRef.current);
  }, []);
  const stop = useCallback(() => {
    setRunning(false);
    if (intervalRef.current) clearInterval(intervalRef.current);
    sessionStorage.removeItem(storageKey);
  }, [storageKey]);
  const reset = useCallback(() => {
    stop();
    setSeconds(initialSeconds);
  }, [initialSeconds, stop]);

  return { seconds, running, start, pause, stop, reset, isFinished: seconds <= 0 };
}

// Re-export for backwards compatibility
export { useTimer as default };
