interface CheckItemProps {
  checked: boolean;
  label: string;
  description?: string;
  onClick: () => void;
}

export function CheckItem({ checked, label, description, onClick }: CheckItemProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full min-h-18 flex items-start gap-3.5 border rounded-xl p-4 sm:p-5 text-left cursor-pointer transition hover:border-accent-green ${
        checked
          ? "border-accent-green bg-accent-green-soft"
          : "border-border"
      }`}
    >
      <div
        className={`w-6 h-6 rounded-md border-2 flex items-center justify-center flex-shrink-0 mt-0.5 transition ${
          checked ? "bg-accent-green border-accent-green" : "border-muted"
        }`}
      >
        {checked && <span className="text-white text-sm font-bold">✓</span>}
      </div>
      <div>
        <div className="text-base font-semibold text-text">{label}</div>
        {description && <div className="text-sm text-muted mt-1 leading-relaxed">{description}</div>}
      </div>
    </button>
  );
}
