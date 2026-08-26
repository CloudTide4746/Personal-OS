import type { ReactNode } from "react";

type QuoteVariant = "info" | "warn" | "success";

interface QuoteProps {
  children: ReactNode;
  variant?: QuoteVariant;
  accent?: "green" | "blue" | "purple" | "amber";
}

const variantStyles: Record<QuoteVariant, { bg: string; border: string; text: string }> = {
  info: {
    bg: "bg-accent-green-soft",
    border: "border-l-accent-green",
    text: "text-accent-green-deep",
  },
  warn: {
    bg: "bg-warn-soft",
    border: "border-l-warn",
    text: "text-[#7a4020]",
  },
  success: {
    bg: "bg-success-soft",
    border: "border-l-success",
    text: "text-[#2d5a3d]",
  },
};

export function Quote({ children, variant = "info" }: QuoteProps) {
  const s = variantStyles[variant];
  return (
    <div className={`${s.bg} border-l-4 ${s.border} px-5 py-4 sm:px-6 sm:py-5 rounded-r-xl text-base ${s.text} mb-6 leading-relaxed`}>
      {children}
    </div>
  );
}
