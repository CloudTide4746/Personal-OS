interface MoodSliderProps {
  label: string;
  emoji: string;
  highLabel: string;
  value: number;
  onChange: (value: number) => void;
}

export function MoodSlider({ label, emoji, highLabel, value, onChange }: MoodSliderProps) {
  return (
    <div className="border border-border rounded-xl p-5 sm:p-6 text-center">
      <div className="text-base font-semibold text-text mb-2">
        {emoji} {label}
      </div>
      <div className="text-3xl font-bold text-text mb-4">{value}</div>
      <input
        type="range"
        min="0"
        max="100"
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mood-range w-full h-2 rounded-full appearance-none cursor-pointer"
        style={{
          background: `linear-gradient(to right, var(--color-success) 0%, var(--color-warn) 50%, #c47f5a 100%)`,
        }}
      />
      <div className="flex justify-between text-sm text-muted mt-2">
        <span>0</span>
        <span>{highLabel} · 100</span>
      </div>
    </div>
  );
}
