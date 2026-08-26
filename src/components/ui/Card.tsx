import type { ReactNode, HTMLAttributes } from "react";

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  className?: string;
}

export function Card({ children, className = "", ...props }: CardProps) {
  return (
    <section className={`bg-card border border-border rounded-xl shadow-card p-5 sm:p-7 xl:p-8 mb-5 ${className}`} {...props}>
      {children}
    </section>
  );
}

interface CardHeaderProps {
  title: string;
  subtitle?: string;
  stepTag?: string;
  accent?: string;
}

export function CardHeader({ title, subtitle, stepTag }: CardHeaderProps) {
  return (
    <div className="mb-6">
      {stepTag && (
        <span className="inline-flex min-h-7 items-center text-xs sm:text-sm font-bold tracking-wider uppercase text-muted bg-light px-3 py-1 rounded-full mb-3">
          {stepTag}
        </span>
      )}
      <h2 className="text-xl sm:text-2xl font-bold text-text leading-tight">{title}</h2>
      {subtitle && <p className="text-sm sm:text-base text-muted mt-2 leading-relaxed max-w-4xl">{subtitle}</p>}
    </div>
  );
}
