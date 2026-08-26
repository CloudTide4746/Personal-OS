interface BadgeProps {
  label: string;
  variant?: "go" | "stuck" | "stop" | "later" | "rest" | "solvable" | "pending" | "uncontrollable" | "default";
}

const badgeStyles: Record<string, string> = {
  go: "bg-success-soft text-success border-success",
  stuck: "bg-warn-soft text-warn border-warn",
  stop: "bg-[#f8e8e8] text-[#b55a5a] border-[#e8c8c8]",
  later: "bg-accent-purple-soft text-accent-purple border-accent-purple",
  rest: "bg-accent-amber-soft text-accent-amber border-accent-amber",
  solvable: "bg-accent-green-soft text-accent-green border-accent-green",
  pending: "bg-accent-amber-soft text-accent-amber-deep border-accent-amber",
  uncontrollable: "bg-[#f0e8f0] text-[#8a6b8a] border-[#d8c8d8]",
  default: "bg-light text-muted border-border",
};

export function Badge({ label, variant = "default" }: BadgeProps) {
  return (
    <span className={`inline-flex min-h-7 items-center text-sm font-medium px-3 py-1 rounded-full border ${badgeStyles[variant]}`}>
      {label}
    </span>
  );
}
