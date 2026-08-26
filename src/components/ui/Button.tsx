import type { ButtonHTMLAttributes, ReactNode } from "react";
import type { AccentColor } from "../../types";

type ButtonVariant = "primary" | "secondary" | "ghost" | "success";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  accent?: AccentColor;
  children: ReactNode;
}

const primaryStyles: Record<AccentColor, string> = {
  green: "bg-accent-green border-accent-green",
  blue: "bg-accent-blue border-accent-blue",
  purple: "bg-accent-purple border-accent-purple",
  amber: "bg-accent-amber border-accent-amber",
};

export function Button({
  variant = "primary",
  accent = "green",
  children,
  className = "",
  disabled,
  ...props
}: ButtonProps) {
  const base =
    "inline-flex min-h-12 min-w-32 items-center justify-center gap-2 font-semibold text-base px-6 py-3 rounded-xl transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed border max-sm:w-full";

  let colorClass: string;
  switch (variant) {
    case "primary":
      colorClass = `${primaryStyles[accent]} text-white hover:opacity-90`;
      break;
    case "success":
      colorClass = "bg-success border-success text-white hover:opacity-90";
      break;
    case "secondary":
      colorClass = "bg-card border-border text-text hover:bg-bg";
      break;
    case "ghost":
      colorClass = "bg-transparent border-transparent text-muted px-4 py-3 hover:text-text hover:bg-bg";
      break;
  }

  return (
    <button className={`${base} ${colorClass} ${className}`} disabled={disabled} {...props}>
      {children}
    </button>
  );
}
