"use client";

import Link from "next/link";
import { FormEvent, useId, useState } from "react";
import { PasswordField } from "@/components/edit/password-field";
import {
  DEFAULT_PASSWORD,
  OFFLINE,
  OWNER_CONTACT_EMAIL,
} from "@/lib/edit-auth-public";

type EditUser = {
  email: string;
  role: string;
  mustChangePassword: boolean;
};

type LoginProps = {
  onSuccess: (user: EditUser) => void;
};

export const LOGIN_MESSAGES = {
  mismatch:
    "That email and password don't match. Check for typos and try again.",
  missing: "Please enter your email and password.",
  server: `Sign-in isn't working right now. Please try again in a few minutes. If it keeps happening, contact ${OWNER_CONTACT_EMAIL}.`,
  offline: OFFLINE,
};

export function EditLoginForm({ onSuccess }: LoginProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const helpId = useId();
  const errorId = useId();

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      let res: Response;
      try {
        res = await fetch("/api/edit/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });
      } catch {
        setError(LOGIN_MESSAGES.offline);
        return;
      }
      const data = (await res.json().catch(() => ({}))) as { user?: EditUser };
      if (res.ok && data.user) {
        onSuccess(data.user);
        return;
      }
      if (res.status === 401) setError(LOGIN_MESSAGES.mismatch);
      else if (res.status === 400) setError(LOGIN_MESSAGES.missing);
      else setError(LOGIN_MESSAGES.server);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md">
      <form
        onSubmit={onSubmit}
        className="space-y-4 border border-line bg-surface/60 p-8"
      >
        <div>
          <p className="eyebrow">Taologos</p>
          <h1 className="mt-3 font-[family-name:var(--font-display)] text-3xl text-cream">
            Edit website
          </h1>
          <p className="mt-2 text-sm text-muted">
            Sign in with your Taologos editor account.
          </p>
        </div>
        <label className="block text-sm">
          <span className="text-muted">Email</span>
          <input
            type="email"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            required
            value={email}
            aria-describedby={error ? errorId : undefined}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-2 w-full border border-line-input bg-background px-3 py-3 outline-none focus:border-accent"
          />
        </label>
        <PasswordField
          label="Password"
          value={password}
          onChange={setPassword}
          autoComplete="current-password"
          describedBy={error ? errorId : undefined}
          after={
            <div className="mt-2">
              <button
                type="button"
                aria-expanded={helpOpen}
                aria-controls={helpId}
                onClick={() => setHelpOpen((v) => !v)}
                className="edit-btn text-xs text-muted underline underline-offset-4 hover:text-cream"
              >
                Forgot your password?
              </button>
              <div
                id={helpId}
                hidden={!helpOpen}
                className="mt-2 border-l-2 border-accent bg-background/60 px-3 py-2 text-xs leading-relaxed text-muted"
              >
                Ask the site owner to reset it from the Users window:{" "}
                <a
                  href={`mailto:${OWNER_CONTACT_EMAIL}?subject=${encodeURIComponent("Please reset my website editor password")}`}
                  className="text-accent-ink underline underline-offset-4"
                >
                  {OWNER_CONTACT_EMAIL}
                </a>
                . You&apos;ll then sign in with the temporary password{" "}
                <span className="font-semibold text-cream">
                  {DEFAULT_PASSWORD}
                </span>{" "}
                and choose a new one.
              </div>
            </div>
          }
        />
        <p
          id={errorId}
          role="alert"
          className={error ? "text-sm text-danger" : "sr-only"}
        >
          {error}
        </p>
        <button
          type="submit"
          disabled={loading}
          className="edit-btn w-full rounded-sm bg-accent px-4 py-3 text-sm font-semibold text-on-accent hover:bg-accent-deep disabled:opacity-60"
        >
          {loading ? "Signing in…" : "Sign in"}
        </button>
      </form>
      <p className="mt-5 text-center text-sm">
        <Link
          href="/"
          className="text-muted underline-offset-4 hover:text-cream hover:underline"
        >
          ← Back to website
        </Link>
      </p>
    </div>
  );
}
