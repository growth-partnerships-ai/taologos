"use client";

import { useCallback, useEffect, useState } from "react";
import { ChangePasswordForm } from "@/components/edit/change-password-form";
import { EditLoginForm } from "@/components/edit/login-form";
import { EditWorkspace } from "@/components/edit/edit-workspace";
import { ThemeToggle } from "@/components/theme-toggle";

type EditUser = {
  email: string;
  role: string;
  mustChangePassword: boolean;
};

export default function EditPage() {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<EditUser | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      await fetch("/api/edit/ensure-users", {
        method: "POST",
        headers: { "x-edit-bootstrap": "1" },
      });
      const res = await fetch("/api/edit/me");
      const data = (await res.json()) as { user: EditUser | null };
      setUser(data.user);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  if (loading) {
    return (
      <main
        aria-busy="true"
        className="flex min-h-screen items-center justify-center px-5 py-16"
      >
        <div
          data-testid="edit-loading"
          className="mx-auto w-full max-w-md animate-pulse space-y-4 border border-line bg-surface/60 p-8"
        >
          <span className="sr-only">Loading…</span>
          <div aria-hidden="true" className="h-3 w-20 bg-line" />
          <div aria-hidden="true" className="h-8 w-48 bg-line" />
          <div aria-hidden="true" className="h-4 w-64 bg-line/70" />
          <div aria-hidden="true" className="mt-6 h-12 bg-line/60" />
          <div aria-hidden="true" className="h-12 bg-line/60" />
          <div aria-hidden="true" className="h-12 bg-accent/30" />
        </div>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="flex min-h-screen items-center justify-center px-5 py-16">
        <ThemeToggle className="fixed right-4 top-4 h-9 w-9" />
        <EditLoginForm onSuccess={(next) => setUser(next)} />
      </main>
    );
  }

  if (user.mustChangePassword) {
    return (
      <main className="flex min-h-screen items-center justify-center px-5 py-16">
        <ThemeToggle className="fixed right-4 top-4 h-9 w-9" />
        <ChangePasswordForm
          email={user.email}
          forced
          onSuccess={() => setUser({ ...user, mustChangePassword: false })}
        />
      </main>
    );
  }

  return (
    <EditWorkspace user={user} onSignOut={() => setUser(null)} />
  );
}
