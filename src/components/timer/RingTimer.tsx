import { useRingTimer } from "../../hooks/useRingTimer";
import { formatTime } from "../../lib/utils";

interface RingTimerProps {
  timerKey: string;
  totalSeconds: number;
  label?: string;
  onSkip?: () => void;
}

export function RingTimer({ timerKey, totalSeconds, label, onSkip }: RingTimerProps) {
  const { seconds, offset, isWarning, start, running } = useRingTimer(timerKey, totalSeconds);
  const CIRCLE = 2 * Math.PI * 64;

  return (
    <div className="flex flex-col items-center py-6">
      <div className="relative w-52 h-52 sm:w-60 sm:h-60 mb-6">
        <svg viewBox="0 0 144 144" className="w-full h-full -rotate-90">
          <circle cx="72" cy="72" r="64" fill="none" stroke="var(--color-light)" strokeWidth="6" />
          <circle
            cx="72"
            cy="72"
            r="64"
            fill="none"
            stroke={isWarning ? "var(--color-warn)" : "var(--color-accent-green)"}
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={CIRCLE}
            strokeDashoffset={offset}
            className="transition-[stroke-dashoffset] duration-200 ease-linear"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`text-4xl sm:text-5xl font-bold tabular-nums ${isWarning ? "text-warn" : "text-text"}`}>
            {formatTime(seconds)}
          </span>
          {label && <span className="text-sm sm:text-base text-muted mt-2">{label}</span>}
        </div>
      </div>
      <div className="flex gap-3 flex-wrap justify-center w-full">
        {!running && seconds === totalSeconds && (
          <button
            onClick={start}
            className="inline-flex min-h-12 min-w-32 items-center justify-center gap-2 font-semibold text-base px-6 py-3 rounded-xl bg-accent-green text-white border border-accent-green hover:opacity-90 transition cursor-pointer max-sm:flex-1"
          >
            开始计时
          </button>
        )}
        {onSkip && (
          <button
            onClick={onSkip}
            className="inline-flex min-h-12 min-w-32 items-center justify-center gap-2 font-semibold text-base px-6 py-3 rounded-xl bg-card border-border text-text hover:bg-bg transition cursor-pointer border max-sm:flex-1"
          >
            跳过
          </button>
        )}
      </div>
    </div>
  );
}
