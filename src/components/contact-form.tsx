"use client";

import { FormEvent, useState } from "react";
import { contactHref } from "@/lib/content/contacts";
import type { ContactData, ContactEntry } from "@/lib/content/types";

const FORM_MESSAGES = {
  sending: "Sending…",
  success: "Thank you. Your message has been sent and we'll be in touch soon.",
  error: "Your message couldn't be sent. Please try again or call us.",
};

export function ContactForm({
  contacts,
  labels,
}: {
  contacts: ContactEntry[];
  labels: ContactData;
}) {
  const [status, setStatus] = useState<"idle" | "loading" | "ok" | "error">(
    "idle",
  );
  const [message, setMessage] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("loading");
    setMessage("");

    const form = event.currentTarget;
    const data = new FormData(form);

    let res: Response;
    try {
      res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: data.get("name"),
          email: data.get("email"),
          phone: data.get("phone"),
          message: data.get("message"),
        }),
      });
    } catch {
      setStatus("error");
      setMessage(FORM_MESSAGES.error);
      return;
    }
    if (res.ok) {
      setStatus("ok");
      setMessage(FORM_MESSAGES.success);
      form.reset();
      return;
    }
    // Only validation messages (400) are written for visitors; anything else gets the standard error.
    const json = (await res.json().catch(() => ({}))) as { error?: string };
    setStatus("error");
    setMessage(
      res.status === 400 && json.error ? json.error : FORM_MESSAGES.error,
    );
  }

  const fieldClass =
    "mt-2 w-full border border-line-input bg-surface-2 px-3 py-3 text-cream outline-none transition placeholder:text-muted/60 focus:border-accent";

  return (
    <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr]">
      <div>
        <ul className="space-y-5">
          {contacts.map((entry) => {
            const href = contactHref(entry);
            return (
              <li key={entry.id}>
                <p className="text-xs uppercase tracking-[0.16em] text-accent-ink">
                  {entry.label}
                </p>
                {href ? (
                  <a
                    href={href}
                    className="mt-1 block text-lg text-cream transition hover:text-accent-ink"
                  >
                    {entry.value}
                  </a>
                ) : (
                  <p className="mt-1 text-lg text-cream">{entry.value}</p>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      <form
        onSubmit={onSubmit}
        className="space-y-4 border border-line bg-surface/50 p-6 md:p-8"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm" htmlFor="contact-name">
            <span className="text-muted">{labels.formNameLabel}</span>
            <input
              id="contact-name"
              required
              name="name"
              autoComplete="name"
              className={fieldClass}
            />
          </label>
          <label className="block text-sm" htmlFor="contact-phone">
            <span className="text-muted">{labels.formPhoneLabel}</span>
            <input
              id="contact-phone"
              name="phone"
              type="tel"
              autoComplete="tel"
              className={fieldClass}
            />
          </label>
        </div>
        <label className="block text-sm" htmlFor="contact-email">
          <span className="text-muted">{labels.formEmailLabel}</span>
          <input
            id="contact-email"
            required
            type="email"
            name="email"
            autoComplete="email"
            className={fieldClass}
          />
        </label>
        <label className="block text-sm" htmlFor="contact-message">
          <span className="text-muted">{labels.formMessageLabel}</span>
          <textarea
            id="contact-message"
            required
            name="message"
            rows={5}
            className={fieldClass}
          />
        </label>
        <button
          type="submit"
          disabled={status === "loading"}
          className="rounded-sm bg-accent px-6 py-3 text-sm font-semibold text-on-accent transition hover:bg-accent-deep disabled:opacity-60"
        >
          {status === "loading"
            ? FORM_MESSAGES.sending
            : labels.formSubmitLabel}
        </button>
        {message ? (
          <p
            className={`text-sm ${
              status === "error" ? "text-danger" : "text-cream"
            }`}
            role="status"
          >
            {message}
          </p>
        ) : null}
      </form>
    </div>
  );
}
