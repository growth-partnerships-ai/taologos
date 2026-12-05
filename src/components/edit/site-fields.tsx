"use client";

import { Field, TextArea, TextInput } from "@/components/edit/fields";
import { LinkPicker } from "@/components/edit/link-picker";
import { SortableList } from "@/components/edit/sortable-list";
import { resolveAnchors } from "@/lib/content/anchors";
import { sectionName } from "@/lib/content/sections";
import type { NavLink, SiteContent } from "@/lib/content/types";

function newId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function describeHref(href: string, content: SiteContent) {
  if (!href) return "Not set";
  if (href.startsWith("#")) {
    const anchors = resolveAnchors(content.sections);
    const section = content.sections.find(
      (s) => anchors.get(s.key) === href.slice(1),
    );
    return section
      ? `Goes to ${sectionName(section.type)}`
      : "Section no longer exists";
  }
  if (href.startsWith("tel:")) return `Calls ${href.slice(4)}`;
  if (href.startsWith("mailto:")) return `Emails ${href.slice(7)}`;
  return href;
}

export function HeaderFields({
  content,
  onChange,
}: {
  content: SiteContent;
  onChange: (content: SiteContent) => void;
}) {
  const setBrand = (partial: Partial<SiteContent["brand"]>) =>
    onChange({ ...content, brand: { ...content.brand, ...partial } });
  const setNav = (partial: Partial<SiteContent["nav"]>) =>
    onChange({ ...content, nav: { ...content.nav, ...partial } });

  return (
    <div className="space-y-4">
      <Field label="Company name">
        <TextInput
          value={content.brand.name}
          onChange={(name) => setBrand({ name })}
          placeholder="e.g. Taologos"
        />
      </Field>
      <Field
        label="Text under the company name"
        hint="Shown in small letters beside the logo."
      >
        <TextInput
          value={content.brand.subtitle}
          onChange={(subtitle) => setBrand({ subtitle })}
          placeholder="e.g. Construction"
        />
      </Field>
      <SortableList<NavLink>
        label="Menu links"
        hint="The links across the top of the page. Drag ☰ to change their order."
        items={content.nav.links}
        onChange={(links) => setNav({ links })}
        itemNoun="menu link"
        createItem={() => ({ id: newId("nav"), label: "", href: "" })}
        summary={(link) => ({
          title: link.label,
          subtitle: describeHref(link.href, content),
        })}
        removeCopy={{
          title: "Remove this menu link?",
          description:
            "It will be removed from the top menu. You can undo for a few seconds after.",
          toast: "Menu link removed.",
        }}
        renderFields={(link, patch) => (
          <>
            <Field label="Text">
              <TextInput
                value={link.label}
                onChange={(label) => patch({ label })}
                placeholder="e.g. Projects"
              />
            </Field>
            <LinkPicker
              value={link.href}
              onChange={(href) => patch({ href })}
              sections={content.sections}
            />
          </>
        )}
      />
      <Field
        label="Header button: text"
        hint="The orange button at the top right. Leave empty to hide it. A menu link that goes to the same place is hidden, so it doesn't show twice."
      >
        <TextInput
          value={content.nav.ctaLabel}
          onChange={(ctaLabel) => setNav({ ctaLabel })}
          placeholder="e.g. Contact us"
        />
      </Field>
      <LinkPicker
        label="Header button: goes to"
        value={content.nav.ctaHref}
        onChange={(ctaHref) => setNav({ ctaHref })}
        sections={content.sections}
      />
      <Field
        label="Menu button text (mobile)"
        hint="On phones the links fold into a menu button."
      >
        <TextInput
          value={content.nav.menuOpenLabel}
          onChange={(menuOpenLabel) => setNav({ menuOpenLabel })}
          placeholder="e.g. Menu"
        />
      </Field>
      <Field label="Close menu text (mobile)">
        <TextInput
          value={content.nav.menuCloseLabel}
          onChange={(menuCloseLabel) => setNav({ menuCloseLabel })}
          placeholder="e.g. Close"
        />
      </Field>
    </div>
  );
}

export function FooterFields({
  content,
  onChange,
}: {
  content: SiteContent;
  onChange: (content: SiteContent) => void;
}) {
  return (
    <div className="space-y-4">
      <Field
        label="Footer text"
        hint="The small line at the very bottom of the page."
      >
        <TextInput
          value={content.footer.note}
          onChange={(note) => onChange({ ...content, footer: { note } })}
          placeholder="e.g. Taologos Construction · Bole, Addis Ababa"
        />
      </Field>
      <Field label="Slogan (shown in the footer and the Hero)">
        <TextInput
          value={content.brand.tagline}
          onChange={(tagline) =>
            onChange({ ...content, brand: { ...content.brand, tagline } })
          }
          placeholder="e.g. Your Vision, Our Construction"
        />
      </Field>
    </div>
  );
}

/** Google shows about this many characters before cutting the text off with "…". */
const GOOGLE_TITLE_LIMIT = 60;
const GOOGLE_DESCRIPTION_LIMIT = 160;

function LengthGuide({ length, limit }: { length: number; limit: number }) {
  const over = length > limit;
  return (
    <span className={over ? "text-warning" : ""}>
      {length} of about {limit} characters
      {over ? ". Google will cut off the end." : "."}
    </span>
  );
}

function truncate(text: string, limit: number) {
  const trimmed = text.trim();
  return trimmed.length > limit
    ? `${trimmed.slice(0, limit - 1).trimEnd()}…`
    : trimmed;
}

export function SettingsFields({
  content,
  onChange,
}: {
  content: SiteContent;
  onChange: (content: SiteContent) => void;
}) {
  const setSeo = (partial: Partial<SiteContent["seo"]>) =>
    onChange({ ...content, seo: { ...content.seo, ...partial } });
  const host = typeof window === "undefined" ? "" : window.location.host;

  return (
    <div className="space-y-4">
      <p className="text-xs leading-snug text-muted">
        How the website appears in Google results, and when its link is shared
        on Telegram, WhatsApp and similar apps.
      </p>
      <Field
        label="Title in Google"
        hint={
          <LengthGuide
            length={content.seo.title.trim().length}
            limit={GOOGLE_TITLE_LIMIT}
          />
        }
      >
        <TextInput
          value={content.seo.title}
          onChange={(title) => setSeo({ title })}
          placeholder="e.g. Taologos Construction | General Contractor in Addis Ababa"
        />
      </Field>
      <Field
        label="Description in Google"
        hint={
          <LengthGuide
            length={content.seo.description.trim().length}
            limit={GOOGLE_DESCRIPTION_LIMIT}
          />
        }
      >
        <TextArea
          value={content.seo.description}
          onChange={(description) => setSeo({ description })}
          rows={4}
          placeholder="One or two sentences about what the company does and where."
        />
      </Field>
      <div>
        <p className="text-sm text-muted">Preview</p>
        <div
          data-google-preview
          className="mt-1.5 rounded-md border border-line bg-white p-4 font-sans"
          aria-label="Preview of the Google result"
        >
          <p className="truncate text-xs text-[#4d5156]">{host}</p>
          <p className="mt-1 text-lg leading-snug text-[#1a0dab]">
            {truncate(content.seo.title, GOOGLE_TITLE_LIMIT) ||
              "Title in Google"}
          </p>
          <p className="mt-1 text-sm leading-snug text-[#4d5156]">
            {truncate(content.seo.description, GOOGLE_DESCRIPTION_LIMIT) ||
              "Description in Google"}
          </p>
        </div>
        <p className="mt-1 text-xs leading-snug text-muted">
          Google updates its results on its own schedule, usually within a few
          days of saving.
        </p>
      </div>
      <Field
        label="Legal name"
        hint="Shown at the bottom of the footer as “© year Legal name. All rights reserved.” Leave empty to hide that line."
      >
        <TextInput
          value={content.brand.legalName}
          onChange={(legalName) =>
            onChange({ ...content, brand: { ...content.brand, legalName } })
          }
          placeholder="e.g. Taologos Construction PLC"
        />
      </Field>
    </div>
  );
}
