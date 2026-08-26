interface EmptyStateProps {
  icon?: string;
  message: string;
  action?: { label: string; onClick: () => void };
}

export function EmptyState({ icon = "📭", message, action }: EmptyStateProps) {
  return (
    <div className="text-center py-16 px-5">
      <div className="text-5xl mb-5">{icon}</div>
      <p className="text-base text-muted mb-6">{message}</p>
      {action && (
        <button
          onClick={action.onClick}
          className="inline-flex min-h-12 min-w-32 items-center justify-center gap-2 font-semibold text-base px-6 py-3 rounded-xl bg-accent-green text-white border border-accent-green hover:opacity-90 transition cursor-pointer"
        >
          {action.label}
        </button>
      )}
    </div>
  );
}
