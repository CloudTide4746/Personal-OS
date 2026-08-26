interface FlowBoxProps {
  label: string;
  text: string;
  variant?: "good" | "bad";
}

export function FlowBox({ label, text, variant = "good" }: FlowBoxProps) {
  const isGood = variant === "good";
  return (
    <div
      className={`w-[124px] min-h-[88px] flex-shrink-0 rounded-lg px-3 py-4 text-center border ${
        isGood
          ? "bg-accent-green-soft border-accent-green text-accent-green-deep"
          : "bg-warn-soft border-warn text-[#7a4020]"
      }`}
    >
      <div className={`text-sm font-bold mb-2 ${isGood ? "text-accent-green" : "text-warn"}`}>{label}</div>
      <div className="text-base leading-relaxed">{text}</div>
    </div>
  );
}

interface FlowDiagramProps {
  steps: { label: string; text: string }[];
  className?: string;
}

export function FlowDiagram({ steps, className = "" }: FlowDiagramProps) {
  return (
    <div className={`flex flex-col sm:flex-row sm:items-stretch items-center sm:justify-start xl:justify-center gap-2 sm:overflow-x-auto mb-7 pb-1 ${className}`}>
      {steps.map((step, i) => (
        <div key={i} className="flex flex-col sm:flex-row items-center gap-2 flex-shrink-0">
          <FlowBox label={step.label} text={step.text} />
          {i < steps.length - 1 && <span className="text-muted text-2xl rotate-90 sm:rotate-0">→</span>}
        </div>
      ))}
    </div>
  );
}
