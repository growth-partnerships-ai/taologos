"use client";

import { Field, TextInput } from "@/components/edit/fields";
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
