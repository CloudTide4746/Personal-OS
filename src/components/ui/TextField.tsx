import type { TextareaHTMLAttributes, InputHTMLAttributes } from "react";

interface TextFieldProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  hint?: string;
}

export function TextField({ label, hint, className = "", ...props }: TextFieldProps) {
  return (
    <div className={`mb-6 ${className}`}>
      <label className="block text-base font-semibold text-text mb-2">{label}</label>
      <textarea
        className="w-full min-h-28 border border-border rounded-xl px-4 py-4 font-inherit text-base leading-relaxed bg-bg text-text transition focus:outline-none focus:border-accent-green focus:shadow-[0_0_0_4px_var(--color-accent-green-soft)] resize-y"
        rows={4}
        {...props}
      />
      {hint && <span className="block text-sm text-muted mt-2 leading-relaxed">{hint}</span>}
    </div>
  );
}

interface TextInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  hint?: string;
}

export function TextInput({ label, hint, className = "", ...props }: TextInputProps) {
  return (
    <div className={`mb-6 ${className}`}>
      <label className="block text-base font-semibold text-text mb-2">{label}</label>
      <input
        type="text"
        className="w-full min-h-12 border border-border rounded-xl px-4 py-3 font-inherit text-base bg-bg text-text transition focus:outline-none focus:border-accent-green focus:shadow-[0_0_0_4px_var(--color-accent-green-soft)]"
        {...props}
      />
      {hint && <span className="block text-sm text-muted mt-2">{hint}</span>}
    </div>
  );
}
