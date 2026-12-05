"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { useContainedScroll } from "@/components/edit/use-contained-scroll";
import { useEditActions } from "@/components/edit/edit-actions";
import { useLayer } from "@/components/edit/use-layer";
import {
  DEFAULT_PASSWORD,
  OFFLINE,
  roleLabel,
  SERVER_TROUBLE,
} from "@/lib/edit-auth-public";

type CmsUserRow = {
  id: string;
  email: string;
  role: string;
  active: boolean;
  mustChangePassword: boolean;
};

type Result = { ok: true } | { ok: false; message: string; code?: string };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const USER_MESSAGES: Record<string, string> = {
  loadFailed:
    "Couldn't load the user list. Check your internet connection and try again.",
  signedOut: "Your sign-in has expired. Reload the page and sign in again.",
  forbidden: "Only the owner can manage users.",
  emptyEmail: "Please enter an email address.",
  invalidEmail: "Please enter a valid email address.",
  exists: "This person already has an account.",
  self: "You can't change your own account here.",
  missing: "That account no longer exists, so the list has been refreshed.",
};

function messageFor(code: string | undefined, status: number) {
  if (code && code in USER_MESSAGES) return USER_MESSAGES[code];
  if (status === 401) return USER_MESSAGES.signedOut;
  if (status === 403) return USER_MESSAGES.forbidden;
  return SERVER_TROUBLE;
}

async function send(method: "POST" | "PATCH", body: object): Promise<Result> {
  let res: Response;
  try {
    res = await fetch("/api/edit/users", {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    return { ok: false, message: OFFLINE };
  }
  if (res.ok) return { ok: true };
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  return {
    ok: false,
    code: data.error,
    message: messageFor(data.error, res.status),
  };
}

async function fetchUsers(): Promise<
  { users: CmsUserRow[] } | { error: string }
> {
  try {
    const res = await fetch("/api/edit/users");
    const data = (await res.json().catch(() => ({}))) as {
      users?: CmsUserRow[];
      error?: string;
    };
    if (res.ok) return { users: data.users || [] };
    if (res.status === 401 || res.status === 403) {
      return { error: messageFor(data.error, res.status) };
    }
    return { error: USER_MESSAGES.loadFailed };
  } catch {
    return { error: USER_MESSAGES.loadFailed };
  }
}

export function UsersPanel({
  currentEmail,
  onClose,
}: {
  currentEmail: string;
  onClose: () => void;
}) {
  const { confirm } = useEditActions();
  const [users, setUsers] = useState<CmsUserRow[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const overlayRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const pressStartedOutside = useRef(false);
  useContainedScroll(overlayRef);
  useLayer({
    active: true,
    onEscape: onClose,
    container: panelRef,
    trap: true,
  });

  useEffect(() => {
    let cancelled = false;
    void fetchUsers().then((result) => {
      if (cancelled) return;
      if ("users" in result) {
        setUsers(result.users);
        setLoadError("");
      } else {
        setLoadError(result.error);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [loadAttempt]);

  const reload = () => setLoadAttempt((n) => n + 1);

  async function run(action: () => Promise<Result>, success: string) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await action();
      if (result.ok) {
        setNotice(success);
        reload();
        return true;
      }
      setError(result.message);
      if (result.code === "missing") reload();
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function addEditor(event: FormEvent) {
    event.preventDefault();
    const address = email.trim().toLowerCase();
    setNotice("");
    if (!address) return setError(USER_MESSAGES.emptyEmail);
    if (!EMAIL_PATTERN.test(address))
      return setError(USER_MESSAGES.invalidEmail);
    if (users?.some((row) => row.email === address)) {
      return setError(USER_MESSAGES.exists);
    }
    const added = await run(
      () => send("POST", { email: address }),
      `Added ${address}. They sign in with the temporary password ${DEFAULT_PASSWORD} and will be asked to choose their own.`,
    );
    if (added) setEmail("");
  }

  async function resetPassword(row: CmsUserRow) {
    const ok = await confirm({
      title: `Reset the password for ${row.email}?`,
      description: `Their password becomes the temporary password ${DEFAULT_PASSWORD}. They'll be asked to choose a new one when they sign in.`,
      danger: true,
      confirmLabel: "Reset password",
    });
    if (!ok) return;
    await run(
      () => send("PATCH", { id: row.id, action: "resetPassword" }),
      `Password reset for ${row.email}. They sign in with the temporary password ${DEFAULT_PASSWORD} and choose a new one.`,
    );
  }

  async function setActive(row: CmsUserRow, active: boolean) {
    if (!active) {
      const ok = await confirm({
        title: `Deactivate ${row.email}?`,
        description:
          "They won't be able to sign in until you activate the account again.",
        danger: true,
        confirmLabel: "Deactivate",
      });
      if (!ok) return;
    }
    await run(
      () => send("PATCH", { id: row.id, action: "setActive", active }),
      active
        ? `${row.email} can sign in again.`
        : `${row.email} can no longer sign in.`,
    );
  }

  async function remove(row: CmsUserRow) {
    const ok = await confirm({
      title: `Remove ${row.email}?`,
      description:
        "They won't be able to sign in any more. You can add them again later.",
      danger: true,
      confirmLabel: "Remove",
    });
    if (!ok) return;
    await run(
      () => send("PATCH", { id: row.id, action: "remove" }),
      `Removed ${row.email}.`,
    );
  }

  return (
    <div
      ref={overlayRef}
      data-testid="users-overlay"
      className="fixed inset-0 z-[70] flex justify-end bg-scrim"
      onPointerDown={(e) => {
        pressStartedOutside.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && pressStartedOutside.current)
          onClose();
        pressStartedOutside.current = false;
      }}
    >
      <aside
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="Users"
        className="h-full w-full max-w-md overflow-y-auto overscroll-contain border-l border-line bg-surface p-5 outline-none"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-[family-name:var(--font-display)] text-2xl text-cream">
            Users
          </h2>
          <button
            type="button"
            className="edit-btn text-xs text-muted"
            onClick={onClose}
          >
            Close
          </button>
        </div>
        <p className="text-sm text-muted">
          As the owner, you can add editors, reset a password to the temporary
          one, stop someone signing in, or remove them.
        </p>

        <form
          onSubmit={addEditor}
          noValidate
          className="mt-6 space-y-3 border border-line p-3"
        >
          <label className="block">
            <span className="text-xs uppercase tracking-wide text-accent-ink">
              Add an editor
            </span>
            <input
              type="email"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-2 w-full border border-line-input bg-background px-3 py-2 text-sm"
            />
          </label>
          <button
            type="submit"
            disabled={busy}
            className="edit-btn rounded-sm bg-accent px-3 py-2 text-xs font-semibold text-on-accent disabled:opacity-60"
          >
            Add editor
          </button>
        </form>

        <p
          role="alert"
          data-testid="users-error"
          className={error ? "mt-4 text-sm text-danger" : "sr-only"}
        >
          {error}
        </p>
        <p
          role="status"
          data-testid="users-notice"
          className={
            notice
              ? "mt-4 border-l-2 border-accent pl-3 text-sm text-cream"
              : "sr-only"
          }
        >
          {notice}
        </p>

        {loadError ? (
          <div className="mt-6 border border-line p-3 text-sm">
            <p className="text-danger" data-testid="users-load-error">
              {loadError}
            </p>
            <button
              type="button"
              className="edit-btn mt-3 text-xs font-semibold text-accent-ink"
              onClick={reload}
            >
              Try again
            </button>
          </div>
        ) : null}

        {users === null && !loadError ? (
          <p className="mt-6 text-sm text-muted">Loading…</p>
        ) : null}

        <ul className="mt-6 space-y-3">
          {(users ?? []).map((row) => {
            const isYou = row.email === currentEmail.toLowerCase();
            return (
              <li
                key={row.id}
                className="border border-line p-3"
                data-user={row.email}
              >
                <p className="flex flex-wrap items-center gap-2 text-sm text-cream">
                  <span className="break-all">{row.email}</span>
                  {isYou ? (
                    <span className="rounded-sm bg-accent/15 px-1.5 py-0.5 text-[11px] font-semibold text-accent-ink">
                      You
                    </span>
                  ) : null}
                </p>
                <p className="mt-1 text-xs text-muted">
                  {roleLabel(row.role)}
                  {row.active ? "" : " · Deactivated, can't sign in"}
                  {row.active && row.mustChangePassword
                    ? " · Hasn't chosen their own password yet"
                    : ""}
                </p>
                {isYou ? null : (
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2">
                    <button
                      type="button"
                      className="edit-btn text-xs text-accent-ink"
                      disabled={busy}
                      onClick={() => void resetPassword(row)}
                    >
                      Reset password
                    </button>
                    <button
                      type="button"
                      className="edit-btn text-xs text-muted"
                      disabled={busy}
                      onClick={() => void setActive(row, !row.active)}
                    >
                      {row.active ? "Deactivate" : "Activate"}
                    </button>
                    <button
                      type="button"
                      className="edit-btn text-xs text-danger"
                      disabled={busy}
                      onClick={() => void remove(row)}
                    >
                      Remove
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </aside>
    </div>
  );
}
