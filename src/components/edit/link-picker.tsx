"use client";

import { useState } from "react";
import { inputClass } from "@/components/edit/fields";
import { sectionSummary } from "@/components/edit/section-frame";
import { resolveAnchors } from "@/lib/content/anchors";
import { sectionName } from "@/lib/content/sections";
import type { PageSection } from "@/lib/content/types";

type Kind = "section" | "phone" | "email" | "web";

function kindOf(href: string): Kind {
  if (!href || href.startsWith("#")) return "section";
  if (href.startsWith("tel:")) return "phone";
  if (href.startsWith("mailto:")) return "email";
  return "web";
}

const KIND_LABEL: Record<Kind, string> = {
  section: "A section on this page",
  phone: "Phone number",
  email: "Email",
  web: "Web address",
};

/** "Goes to" control: a section on the page, a phone number, an email, or a web address. */
export function LinkPicker({
  label = "Goes to",
  value,
  onChange,
  sections,
}: {
  label?: string;
  value: string;
  onChange: (href: string) => void;
  sections: PageSection[];
}) {
  const [kind, setKind] = useState<Kind>(() => kindOf(value));
  const anchors = resolveAnchors(sections);
  const options = sections.map((section) => {
    const summary = sectionSummary(section);
    const name = sectionName(section.type);
    return {
      anchor: anchors.get(section.key) ?? "",
      label: `${name}${summary && summary !== name ? ` – ${summary}` : ""}${section.enabled ? "" : " (hidden)"}`,
    };
  });
  const currentAnchor = value.startsWith("#") ? value.slice(1) : "";
  const missing =
    kind === "section" &&
    currentAnchor !== "" &&
    !options.some((o) => o.anchor === currentAnchor);

  function changeKind(next: Kind) {
    setKind(next);
    if (next !== kindOf(value) || !value)
      onChange(
        next === "section" ? (options[0] ? `#${options[0].anchor}` : "") : "",
      );
  }

  return (
    <div className="block text-sm">
      <span className="text-muted">{label}</span>
      <div className="mt-1.5 space-y-2">
        <select
          className={inputClass}
          value={kind}
          aria-label={`${label}: type of link`}
          onChange={(e) => changeKind(e.target.value as Kind)}
        >
          {(Object.keys(KIND_LABEL) as Kind[]).map((k) => (
            <option key={k} value={k}>
              {KIND_LABEL[k]}
            </option>
          ))}
        </select>

        {kind === "section" ? (
          <select
            className={`${inputClass} ${missing ? "border-red-400/70" : ""}`}
            aria-label={`${label}: section`}
            value={missing ? "" : currentAnchor}
            onChange={(e) => onChange(`#${e.target.value}`)}
          >
            {missing || !currentAnchor ? (
              <option value="">Choose a section…</option>
            ) : null}
            {options.map((o) => (
              <option key={o.anchor} value={o.anchor}>
                {o.label}
              </option>
            ))}
          </select>
        ) : null}
        {kind === "phone" ? (
          <input
            className={inputClass}
            type="tel"
            aria-label={`${label}: phone number`}
            placeholder="e.g. +251 91 012 7252"
            value={value.replace(/^tel:/, "")}
            onChange={(e) =>
              onChange(`tel:${e.target.value.replace(/[^\d+\s-]/g, "")}`)
            }
          />
        ) : null}
        {kind === "email" ? (
          <input
            className={inputClass}
            type="email"
            aria-label={`${label}: email address`}
            placeholder="e.g. info@taologos.com"
            value={value.replace(/^mailto:/, "")}
            onChange={(e) => onChange(`mailto:${e.target.value.trim()}`)}
          />
        ) : null}
        {kind === "web" ? (
          <input
            className={inputClass}
            type="url"
            aria-label={`${label}: web address`}
            placeholder="https://"
            value={value}
            onChange={(e) => onChange(e.target.value.trim())}
            onBlur={() => {
              if (value && !/^[a-z]+:/i.test(value))
                onChange(`https://${value}`);
            }}
          />
        ) : null}
      </div>
      {missing ? (
        <p role="alert" className="mt-1 text-xs text-red-300">
          This section no longer exists. Choose another one.
        </p>
      ) : (
        <p className="mt-1 text-xs leading-snug text-muted/80">
          {kind === "section"
            ? "Clicking scrolls to that section."
            : kind === "phone"
              ? "On a phone, tapping it starts a call."
              : kind === "email"
                ? "Clicking opens a new email to this address."
                : "Opens the other website in a new tab."}
        </p>
      )}
    </div>
  );
}
