interface StatCardProps {
  value: number | string;
  label: string;
  accent?: string;
  className?: string;
}

export function StatCard({ value, label, accent = "green", className = "" }: StatCardProps) {
  return (
    <div className={`min-h-28 bg-card border border-border rounded-xl p-5 sm:p-6 flex flex-col items-center justify-center text-center shadow-card ${className}`}>
      <div
        className="text-3xl sm:text-4xl font-bold leading-none mb-2"
        style={{ color: `var(--color-accent-${accent})` }}
      >
        {value}
      </div>
      <div className="text-sm text-muted">{label}</div>
    </div>
  );
}
