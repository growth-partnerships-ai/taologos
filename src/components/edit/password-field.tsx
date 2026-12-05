"use client";

import { useId, useState, type ReactNode } from "react";

type Props = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: "current-password" | "new-password";
  describedBy?: string;
  invalid?: boolean;
  after?: ReactNode;
};

export function PasswordField({
  label,
  value,
  onChange,
  autoComplete,
  describedBy,
  invalid,
  after,
}: Props) {
  const id = useId();
  const [shown, setShown] = useState(false);

  return (
    <div className="text-sm">
      <label htmlFor={id} className="text-muted">
        {label}
      </label>
      <div className="relative mt-2">
        <input
          id={id}
          type={shown ? "text" : "password"}
          autoComplete={autoComplete}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          required
          value={value}
          aria-describedby={describedBy}
          aria-invalid={invalid || undefined}
          onChange={(e) => onChange(e.target.value)}
          className={`w-full border bg-background py-3 pl-3 pr-20 outline-none focus:border-accent ${
            invalid ? "border-danger-base/70" : "border-line-input"
          }`}
        />
        <button
          type="button"
          aria-controls={id}
          onClick={() => setShown((v) => !v)}
          className="edit-btn absolute inset-y-1 right-1 rounded-sm px-3 text-xs font-semibold text-muted hover:text-cream"
        >
          {shown ? "Hide" : "Show"}
          <span className="sr-only"> password</span>
        </button>
      </div>
      {after}
    </div>
  );
}
