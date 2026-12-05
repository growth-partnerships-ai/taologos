"use client";

import { FormEvent, useId, useState } from "react";
import { PasswordField } from "@/components/edit/password-field";
import {
  DEFAULT_PASSWORD,
  MIN_PASSWORD_LENGTH,
  newPasswordProblem,
  OFFLINE,
  SERVER_TROUBLE,
} from "@/lib/edit-auth-public";

type Props = {
  email: string;
  forced: boolean;
  onSuccess: () => void;
};

const MESSAGES = {
  mismatch: "Passwords don't match.",
  signedOut: "Your sign-in has expired. Reload the page and sign in again.",
  wrongCurrent: "Your current password is incorrect.",
};

export function ChangePasswordForm({ email, forced, onSuccess }: Props) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const rulesId = useId();
  const mismatchId = useId();
  const errorId = useId();

  const mismatch =
    confirmPassword !== "" &&
    confirmPassword !== newPassword &&
    !newPassword.startsWith(confirmPassword);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    const problem = newPasswordProblem(newPassword);
    if (problem) {
      setError(problem);
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(MESSAGES.mismatch);
      return;
    }
    setLoading(true);
    try {
      let res: Response;
      try {
        res = await fetch("/api/edit/change-password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            currentPassword: forced ? undefined : currentPassword,
            newPassword,
          }),
        });
      } catch {
        setError(OFFLINE);
        return;
      }
      if (res.ok) {
        onSuccess();
        return;
      }
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        message?: string;
      };
      if (data.error === "rule" && data.message) setError(data.message);
      else if (data.error === "wrongCurrent") setError(MESSAGES.wrongCurrent);
      else if (res.status === 401) setError(MESSAGES.signedOut);
      else setError(SERVER_TROUBLE);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="mx-auto w-full max-w-md space-y-4 border border-line bg-surface/60 p-8"
    >
      <div>
        <p className="eyebrow">Security</p>
        <h1 className="mt-3 font-[family-name:var(--font-display)] text-3xl text-cream">
          {forced ? "Choose a new password" : "Change password"}
        </h1>
        <p className="mt-2 text-sm text-muted">
          Signed in as {email}.
          {forced
            ? " You signed in with the temporary password, so please choose your own."
            : ""}
        </p>
      </div>
      {!forced ? (
        <PasswordField
          label="Current password"
          value={currentPassword}
          onChange={setCurrentPassword}
          autoComplete="current-password"
        />
      ) : null}
      <PasswordField
        label="New password"
        value={newPassword}
        onChange={setNewPassword}
        autoComplete="new-password"
        describedBy={rulesId}
        after={
          <p id={rulesId} className="mt-2 text-xs text-muted">
            At least {MIN_PASSWORD_LENGTH} characters, and not the temporary
            password {DEFAULT_PASSWORD}.
          </p>
        }
      />
      <PasswordField
        label="Confirm new password"
        value={confirmPassword}
        onChange={setConfirmPassword}
        autoComplete="new-password"
        invalid={mismatch}
        describedBy={mismatch ? mismatchId : undefined}
        after={
          mismatch ? (
            <p id={mismatchId} className="mt-2 text-xs text-red-300">
              {MESSAGES.mismatch}
            </p>
          ) : null
        }
      />
      <p
        id={errorId}
        role="alert"
        className={error ? "text-sm text-red-300" : "sr-only"}
      >
        {error}
      </p>
      <button
        type="submit"
        disabled={loading}
        className="edit-btn w-full rounded-sm bg-accent px-4 py-3 text-sm font-semibold text-background hover:bg-accent-deep disabled:opacity-60"
      >
        {loading ? "Saving…" : "Save new password"}
      </button>
    </form>
  );
}
