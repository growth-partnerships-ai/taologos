"use client";

import type {
  InputHTMLAttributes,
  ReactNode,
  TextareaHTMLAttributes,
} from "react";

export const inputClass =
  "w-full border border-line-input bg-background px-3 py-2 text-sm text-cream outline-none placeholder:text-muted/50 focus:border-accent";

export function Field({
  label,
  hint,
  children,
  as = "label",
}: {
  label: string;
  hint?: ReactNode;
  children: ReactNode;
  /** Use "div" when the field holds several controls (a label can only wrap one). */
  as?: "label" | "div";
}) {
  const Tag = as;
  return (
    <Tag className="block text-sm">
      <span className="text-muted">{label}</span>
      <div className="mt-1.5">{children}</div>
      {hint ? (
        <p className="mt-1 text-xs leading-snug text-muted">{hint}</p>
      ) : null}
    </Tag>
  );
}

export function TextInput({
  value,
  onChange,
  className = "",
  ...rest
}: Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange"> & {
  value: string | undefined;
  onChange: (value: string) => void;
}) {
  return (
    <input
      className={`${inputClass} ${className}`}
      value={value ?? ""}
      onChange={(e) => onChange(e.target.value)}
      {...rest}
    />
  );
}

export function TextArea({
  value,
  onChange,
  rows = 3,
  className = "",
  ...rest
}: Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "value" | "onChange"> & {
  value: string | undefined;
  onChange: (value: string) => void;
}) {
  return (
    <textarea
      className={`${inputClass} resize-y leading-relaxed ${className}`}
      rows={rows}
      value={value ?? ""}
      onChange={(e) => onChange(e.target.value)}
      {...rest}
    />
  );
}

export const LINE_BREAK_HINT =
  "Press Enter for a new line. Leave an empty line to start a new paragraph.";
