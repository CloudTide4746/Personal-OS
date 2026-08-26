import { useCallback } from "react";
import { useTimer } from "./useTimer";

/** SVG ring constants (r=64) */
export const RING_RADIUS = 64;
export const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS; // ≈ 402.12

/**
 * SVG ring countdown timer hook.
 * Returns timer state + SVG circle props for rendering.
 */
export function useRingTimer(key: string, initialSeconds: number) {
  const timer = useTimer(key, initialSeconds);
  const fraction = timer.seconds / initialSeconds;
  const offset = RING_CIRCUMFERENCE * (1 - fraction);
  const isWarning = timer.seconds < 60;

  const start = useCallback(() => {
    sessionStorage.setItem(`${key}_total`, String(initialSeconds));
    timer.start();
  }, [key, initialSeconds, timer]);

  return {
    ...timer,
    offset,
    fraction,
    isWarning,
    start,
    totalSeconds: initialSeconds,
  };
}

export { useRingTimer as default };
