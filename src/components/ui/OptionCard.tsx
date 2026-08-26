interface OptionCardProps {
  selected: boolean;
  onClick: () => void;
  title: string;
  description?: string;
  hint?: string;
}

export function OptionCard({ selected, onClick, title, description, hint }: OptionCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full min-h-24 border rounded-xl p-5 sm:p-6 text-left cursor-pointer transition hover:border-accent-green ${
        selected ? "border-accent-green bg-accent-green-soft" : "border-border"
      }`}
    >
      <div className="text-base sm:text-lg font-bold text-text">{title}</div>
      {description && <div className="text-sm sm:text-base text-muted mt-1.5 leading-relaxed">{description}</div>}
      {hint && (
        <div className="text-sm text-accent-green-deep mt-3 pt-3 border-t border-accent-green/20 leading-relaxed font-medium">
          💡 {hint}
        </div>
      )}
    </button>
  );
}

interface VerdictCardProps {
  selected: boolean;
  onClick: () => void;
  icon: string;
  title: string;
  description: string;
  action: string;
}

export function VerdictCard({ selected, onClick, icon, title, description, action }: VerdictCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full min-h-28 border rounded-xl p-5 sm:p-6 text-left cursor-pointer transition hover:border-accent-green ${
        selected ? "border-accent-green bg-accent-green-soft" : "border-border"
      }`}
    >
      <div className="text-3xl mb-2">{icon}</div>
      <div className="text-lg font-bold text-text">{title}</div>
      <div className="text-base text-muted mt-1.5 mb-3 leading-relaxed">{description}</div>
      <div className="text-sm text-accent-green-deep font-semibold">{action}</div>
    </button>
  );
}
