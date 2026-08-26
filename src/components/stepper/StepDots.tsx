interface StepDotsProps {
  current: number;
  total: number;
  accent?: "green" | "blue" | "purple" | "amber";
}

const accentStyles = {
  green: "bg-accent-green",
  blue: "bg-accent-blue",
  purple: "bg-accent-purple",
  amber: "bg-accent-amber",
};

const currentStyles = {
  green: "bg-accent-green/55",
  blue: "bg-accent-blue/55",
  purple: "bg-accent-purple/55",
  amber: "bg-accent-amber/55",
};

export function StepDots({ current, total, accent = "green" }: StepDotsProps) {
  return (
    <div className="flex gap-2 mb-7" aria-label={`第 ${current} 步，共 ${total} 步`}>
      {Array.from({ length: total + 1 }, (_, i) => (
        <div
          key={i}
          className={`flex-1 h-2 rounded-full transition-colors ${
            i < current
              ? accentStyles[accent]
              : i === current
                ? `${currentStyles[accent]} animate-pulse-dot`
                : "bg-light"
          }`}
        />
      ))}
    </div>
  );
}
