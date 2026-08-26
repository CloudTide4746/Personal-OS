interface PhaseBarProps {
  phases: string[];
  current: number;
  accent?: "green" | "blue" | "purple" | "amber";
}

const accentStyles = {
  green: "bg-accent-green",
  blue: "bg-accent-blue",
  purple: "bg-accent-purple",
  amber: "bg-accent-amber",
};

export function PhaseBar({ phases, current, accent = "green" }: PhaseBarProps) {
  return (
    <div className="overflow-x-auto mb-7 pb-2">
      <div className="flex items-center min-w-[560px]">
      {phases.map((label, i) => (
        <div key={i} className="flex items-center flex-1 last:flex-none">
          <div className="flex flex-col items-center">
            <div
              className={`w-4 h-4 rounded-full transition-colors ${
                i < current
                  ? accentStyles[accent]
                  : i === current
                    ? `${accentStyles[accent]} animate-pulse-dot`
                    : "bg-light"
              }`}
            />
            <span
              className={`text-xs sm:text-sm font-medium mt-2 whitespace-nowrap ${
                i <= current ? "text-text" : "text-muted"
              }`}
            >
              {label}
            </span>
          </div>
          {i < phases.length - 1 && (
            <div
              className={`flex-1 h-0.5 mx-2 mb-6 transition-colors ${
                i < current ? accentStyles[accent] : "bg-light"
              }`}
            />
          )}
        </div>
      ))}
      </div>
    </div>
  );
}
