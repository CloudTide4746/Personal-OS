import type { ReactNode } from "react";

interface ControlCardProps {
  number: number;
  title: string;
  children: ReactNode;
}

export function ControlCard({ number, title, children }: ControlCardProps) {
  return (
    <div className="border border-border rounded-xl p-5 sm:p-6 mb-4">
      <div className="flex items-center gap-3 mb-3">
        <span className="w-8 h-8 rounded-full bg-accent-green text-white text-sm font-bold flex items-center justify-center flex-shrink-0">
          {number}
        </span>
        <span className="text-lg font-bold text-text">{title}</span>
      </div>
      <div>{children}</div>
    </div>
  );
}
