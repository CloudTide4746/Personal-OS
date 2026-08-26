interface ChipProps {
  label: string;
  selected?: boolean;
  onClick?: () => void;
}

export function Chip({ label, selected = false, onClick }: ChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex min-h-11 items-center justify-center px-4 py-2 rounded-full text-sm font-semibold transition cursor-pointer select-none border ${
        selected
          ? "bg-accent-green text-white border-accent-green"
          : "bg-card text-text border-border hover:border-accent-green"
      }`}
    >
      {label}
    </button>
  );
}

interface ChipGroupProps {
  chips: { label: string; value: string }[];
  selected: string | null;
  onSelect: (value: string) => void;
  className?: string;
}

export function ChipGroup({ chips, selected, onSelect, className = "" }: ChipGroupProps) {
  return (
    <div className={`flex flex-wrap gap-2.5 ${className}`}>
      {chips.map((chip) => (
        <Chip
          key={chip.value}
          label={chip.label}
          selected={selected === chip.value}
          onClick={() => onSelect(chip.value)}
        />
      ))}
    </div>
  );
}
