"use client";

import { useCallback, useState } from "react";
import type {
  CertificateItem,
  ClientLogo,
  ContactEntry,
  GalleryImage,
  PageSection,
  ServiceItem,
  SiteContent,
  StatItem,
  TeamMember,
  TestimonialItem,
  ValueItem,
} from "@/lib/content/types";
import {
  Field,
  LINE_BREAK_HINT,
  TextArea,
  TextInput,
  inputClass,
} from "@/components/edit/fields";
import {
  ImageAddButton,
  ImageUploadField,
} from "@/components/edit/image-upload-field";
import { LinkPicker } from "@/components/edit/link-picker";
import { SortableList } from "@/components/edit/sortable-list";
import { CONTACT_KINDS } from "@/lib/content/contacts";
import {
  ProjectsEditor,
  type ProjectsFocusTarget,
  type ProjectsSelection,
} from "@/components/edit/projects-editor";

function newId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

type Props = {
  section: PageSection;
  content: SiteContent;
  onChange: (section: PageSection) => void;
  onChangeContacts?: (contacts: SiteContent["contacts"]) => void;
  onToggleEnabled: () => void;
  onDelete?: () => void;
  canDelete: boolean;
  projectTarget?: ProjectsFocusTarget | null;
  onProjectSelectionChange?: (selection: ProjectsSelection) => void;
  /** Position among the movable (non-Hero) sections; absent for the Hero. */
  order?: { index: number; total: number; onMove: (direction: -1 | 1) => void };
};

/** The small heading, title and (optionally) the text under the title that most sections share. */
function Heading({
  data,
  patch,
  intro = false,
  titlePlaceholder,
}: {
  data: { eyebrow?: string; title?: string; intro?: string };
  patch: (partial: Record<string, unknown>) => void;
  intro?: boolean;
  titlePlaceholder?: string;
}) {
  return (
    <>
      <Field
        label="Small heading above the title"
        hint="Short orange text, usually one or two words."
      >
        <TextInput
          value={data.eyebrow}
          onChange={(eyebrow) => patch({ eyebrow })}
          placeholder="e.g. What we do"
        />
      </Field>
      <Field label="Title">
        <TextInput
          value={data.title}
          onChange={(title) => patch({ title })}
          placeholder={titlePlaceholder}
        />
      </Field>
      {intro ? (
        <Field label="Text under the title" hint={LINE_BREAK_HINT}>
          <TextArea
            value={data.intro}
            onChange={(value) => patch({ intro: value })}
            rows={3}
          />
        </Field>
      ) : null}
    </>
  );
}

const CONTACT_KIND_HINT: Record<ContactEntry["kind"], string> = {
  phone: "On a phone, tapping it starts a call.",
  email: "Clicking it opens a new email to this address.",
  address: "Shown as plain text.",
  other: "Shown as plain text, e.g. opening hours.",
};

const removeCopy = (noun: string, from: string) => ({
  title: `Remove this ${noun}?`,
  description: `It will be removed from ${from}. You can undo for a few seconds after.`,
  toast: `${noun.charAt(0).toUpperCase()}${noun.slice(1)} removed.`,
});

export function SectionFields({
  section,
  content,
  onChange,
  onChangeContacts,
  onToggleEnabled,
  onDelete,
  canDelete,
  projectTarget,
  onProjectSelectionChange,
  order,
}: Props) {
  const [projectOpen, setProjectOpen] = useState(false);
  const drilledIn = section.type === "projects" && projectOpen;
  const handleProjectSelection = useCallback(
    (selection: ProjectsSelection) => {
      setProjectOpen(Boolean(selection.projectId));
      onProjectSelectionChange?.(selection);
    },
    [onProjectSelectionChange],
  );

  function patchData(partial: Record<string, unknown>) {
    onChange({
      ...section,
      data: { ...section.data, ...partial },
    } as PageSection);
  }

  return (
    <div className="space-y-4">
      {drilledIn ? null : (
        <div className="space-y-3 border-b border-line pb-4">
          <label className="flex items-center gap-2 text-sm text-cream">
            <input
              type="checkbox"
              checked={section.enabled}
              onChange={onToggleEnabled}
            />
            Show on website
          </label>
          {order ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="edit-btn rounded-sm border border-line px-3 py-1.5 text-xs text-cream disabled:opacity-40"
                disabled={order.index === 0}
                onClick={() => order.onMove(-1)}
              >
                ↑ Move up
              </button>
              <button
                type="button"
                className="edit-btn rounded-sm border border-line px-3 py-1.5 text-xs text-cream disabled:opacity-40"
                disabled={order.index === order.total - 1}
                onClick={() => order.onMove(1)}
              >
                ↓ Move down
              </button>
              <span className="ml-auto text-xs text-muted">
                Section {order.index + 2} of {order.total + 1}
              </span>
            </div>
          ) : section.type === "hero" ? (
            <p className="text-xs text-muted">
              The Hero always stays at the top of the page.
            </p>
          ) : null}
        </div>
      )}

      {section.type === "hero" ? (
        <>
          <Field
            label="Small heading above the title"
            hint="Short orange text above the headline."
          >
            <TextInput
              value={section.data.eyebrow}
              onChange={(eyebrow) => patchData({ eyebrow })}
              placeholder="e.g. Company profile 2026"
            />
          </Field>
          <Field
            label="Headline"
            hint="If left empty, the slogan from the footer is shown instead."
          >
            <TextInput
              value={section.data.headline}
              onChange={(headline) => patchData({ headline })}
              placeholder="e.g. Your Vision, Our Construction"
            />
          </Field>
          <Field label="Text under the headline" hint={LINE_BREAK_HINT}>
            <TextArea
              value={section.data.supporting}
              onChange={(supporting) => patchData({ supporting })}
            />
          </Field>
          <ImageUploadField
            label="Background photo"
            value={section.data.image}
            onChange={(image) => patchData({ image })}
            removeEffect="The Hero will show a plain dark background."
            alt={section.data.imageAlt}
            onAltChange={(imageAlt) => patchData({ imageAlt })}
            altPlaceholder="e.g. Tower cranes over a building site at night"
          />
          <Field label="Main button: text">
            <TextInput
              value={section.data.primaryCtaLabel}
              onChange={(primaryCtaLabel) => patchData({ primaryCtaLabel })}
              placeholder="e.g. View projects"
            />
          </Field>
          <LinkPicker
            label="Main button: goes to"
            value={section.data.primaryCtaHref}
            onChange={(primaryCtaHref) => patchData({ primaryCtaHref })}
            sections={content.sections}
          />
          <Field label="Second button: text">
            <TextInput
              value={section.data.secondaryCtaLabel}
              onChange={(secondaryCtaLabel) => patchData({ secondaryCtaLabel })}
              placeholder="e.g. Contact us"
            />
          </Field>
          <LinkPicker
            label="Second button: goes to"
            value={section.data.secondaryCtaHref}
            onChange={(secondaryCtaHref) => patchData({ secondaryCtaHref })}
            sections={content.sections}
          />
        </>
      ) : null}

      {section.type === "whoWeAre" ? (
        <>
          <Heading
            data={section.data}
            patch={patchData}
            titlePlaceholder="e.g. Who we are"
          />
          <Field label="Text" hint={LINE_BREAK_HINT}>
            <TextArea
              value={section.data.body}
              onChange={(body) => patchData({ body })}
              rows={6}
            />
          </Field>
          <StringList
            label="Credentials"
            hint="Short lines shown in boxes beside the text."
            items={section.data.credentials}
            onChange={(credentials) => patchData({ credentials })}
            itemNoun="credential"
            placeholder="e.g. Grade 6 general contractor licence"
            from="Who we are"
          />
        </>
      ) : null}

      {section.type === "missionVision" ? (
        <>
          <Field label="Mission title">
            <TextInput
              value={section.data.missionTitle}
              onChange={(missionTitle) => patchData({ missionTitle })}
              placeholder="e.g. Mission"
            />
          </Field>
          <Field label="Mission text" hint={LINE_BREAK_HINT}>
            <TextArea
              value={section.data.missionBody}
              onChange={(missionBody) => patchData({ missionBody })}
              rows={4}
            />
          </Field>
          <Field label="Vision title">
            <TextInput
              value={section.data.visionTitle}
              onChange={(visionTitle) => patchData({ visionTitle })}
              placeholder="e.g. Vision"
            />
          </Field>
          <Field label="Vision text" hint={LINE_BREAK_HINT}>
            <TextArea
              value={section.data.visionBody}
              onChange={(visionBody) => patchData({ visionBody })}
              rows={4}
            />
          </Field>
        </>
      ) : null}

      {section.type === "values" ? (
        <>
          <Heading
            data={section.data}
            patch={patchData}
            intro
            titlePlaceholder="e.g. Values"
          />
          <SortableList<ValueItem>
            label="Values"
            items={section.data.items}
            onChange={(items) => patchData({ items })}
            itemNoun="value"
            createItem={() => ({
              id: newId("value"),
              title: "",
              description: "",
            })}
            summary={(item) => ({
              title: item.title,
              subtitle: item.description,
            })}
            removeCopy={removeCopy("value", "Values")}
            renderFields={(item, patch) => (
              <>
                <Field label="Title">
                  <TextInput
                    value={item.title}
                    onChange={(title) => patch({ title })}
                    placeholder="e.g. Quality"
                  />
                </Field>
                <Field label="Description" hint={LINE_BREAK_HINT}>
                  <TextArea
                    value={item.description}
                    onChange={(description) => patch({ description })}
                  />
                </Field>
              </>
            )}
          />
        </>
      ) : null}

      {section.type === "services" ? (
        <>
          <Heading
            data={section.data}
            patch={patchData}
            titlePlaceholder="e.g. Services"
          />
          <ImageUploadField
            label="Background photo"
            hint="Shown faded behind the services."
            value={section.data.image}
            onChange={(image) => patchData({ image })}
            removeEffect="The section will show a plain dark background."
          />
          <SortableList<ServiceItem>
            label="Services"
            items={section.data.items}
            onChange={(items) => patchData({ items })}
            itemNoun="service"
            createItem={() => ({
              id: newId("service"),
              title: "",
              description: "",
            })}
            summary={(item) => ({
              title: item.title,
              subtitle: item.description,
            })}
            removeCopy={removeCopy("service", "Services")}
            renderFields={(item, patch) => (
              <>
                <Field label="Service name">
                  <TextInput
                    value={item.title}
                    onChange={(title) => patch({ title })}
                    placeholder="e.g. Building construction"
                  />
                </Field>
                <Field label="Description" hint={LINE_BREAK_HINT}>
                  <TextArea
                    value={item.description}
                    onChange={(description) => patch({ description })}
                  />
                </Field>
              </>
            )}
          />
        </>
      ) : null}

      {section.type === "contact" ? (
        <>
          <Heading
            data={section.data}
            patch={patchData}
            intro
            titlePlaceholder="e.g. Contact us"
          />
          <SortableList<ContactEntry>
            label="Contact details"
            hint="Phone numbers, emails and addresses shown beside the form."
            items={content.contacts}
            onChange={(contacts) => onChangeContacts?.(contacts)}
            itemNoun="contact detail"
            createItem={() => ({
              id: newId("contact"),
              label: "Phone",
              value: "",
              kind: "phone",
            })}
            summary={(entry) => ({ title: entry.value, subtitle: entry.label })}
            removeCopy={removeCopy("contact detail", "the Contact section")}
            renderFields={(entry, patch) => {
              const kindInfo =
                CONTACT_KINDS.find((k) => k.kind === entry.kind) ??
                CONTACT_KINDS[3];
              return (
                <>
                  <Field label="Type" hint={CONTACT_KIND_HINT[entry.kind]}>
                    <select
                      className={inputClass}
                      value={entry.kind}
                      onChange={(e) => {
                        const kind = e.target.value as ContactEntry["kind"];
                        const next = CONTACT_KINDS.find(
                          (k) => k.kind === kind,
                        )!;
                        const labelIsDefault =
                          !entry.label.trim() ||
                          entry.label.trim() === kindInfo.label;
                        patch({
                          kind,
                          href: undefined,
                          ...(labelIsDefault ? { label: next.label } : {}),
                        });
                      }}
                    >
                      {CONTACT_KINDS.map((k) => (
                        <option key={k.kind} value={k.kind}>
                          {k.label}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field
                    label="Label"
                    hint="The small heading above it, shown exactly as you type it."
                  >
                    <TextInput
                      value={entry.label}
                      onChange={(label) => patch({ label })}
                      placeholder={`e.g. ${kindInfo.label}`}
                    />
                  </Field>
                  <Field
                    label={kindInfo.kind === "other" ? "Text" : kindInfo.label}
                  >
                    <TextInput
                      value={entry.value}
                      onChange={(value) => patch({ value })}
                      placeholder={kindInfo.placeholder}
                      type={
                        entry.kind === "email"
                          ? "email"
                          : entry.kind === "phone"
                            ? "tel"
                            : "text"
                      }
                    />
                  </Field>
                </>
              );
            }}
          />
          <Field label="Form field: Name">
            <TextInput
              value={section.data.formNameLabel}
              onChange={(formNameLabel) => patchData({ formNameLabel })}
            />
          </Field>
          <Field label="Form field: Phone">
            <TextInput
              value={section.data.formPhoneLabel}
              onChange={(formPhoneLabel) => patchData({ formPhoneLabel })}
            />
          </Field>
          <Field label="Form field: Email">
            <TextInput
              value={section.data.formEmailLabel}
              onChange={(formEmailLabel) => patchData({ formEmailLabel })}
            />
          </Field>
          <Field label="Form field: Message">
            <TextInput
              value={section.data.formMessageLabel}
              onChange={(formMessageLabel) => patchData({ formMessageLabel })}
            />
          </Field>
          <Field label="Send button text">
            <TextInput
              value={section.data.formSubmitLabel}
              onChange={(formSubmitLabel) => patchData({ formSubmitLabel })}
              placeholder="e.g. Send message"
            />
          </Field>
        </>
      ) : null}

      {section.type === "projects" ? (
        <ProjectsEditor
          section={section}
          onChange={onChange}
          target={projectTarget}
          onSelectionChange={handleProjectSelection}
        />
      ) : null}

      {section.type === "simpleText" ? (
        <>
          <Heading data={section.data} patch={patchData} />
          <Field label="Text" hint={LINE_BREAK_HINT}>
            <TextArea
              value={section.data.body}
              onChange={(body) => patchData({ body })}
              rows={6}
            />
          </Field>
        </>
      ) : null}

      {section.type === "imageText" ? (
        <>
          <Heading data={section.data} patch={patchData} />
          <Field label="Text" hint={LINE_BREAK_HINT}>
            <TextArea
              value={section.data.body}
              onChange={(body) => patchData({ body })}
              rows={5}
            />
          </Field>
          <ImageUploadField
            label="Photo"
            value={section.data.image}
            onChange={(image) => patchData({ image })}
            removeEffect="The text will fill the full width."
            alt={section.data.imageAlt}
            onAltChange={(imageAlt) => patchData({ imageAlt })}
          />
          <Field label="Photo side">
            <select
              className={inputClass}
              value={section.data.imagePosition}
              onChange={(e) =>
                patchData({
                  imagePosition: e.target.value === "right" ? "right" : "left",
                })
              }
            >
              <option value="left">Photo on the left</option>
              <option value="right">Photo on the right</option>
            </select>
          </Field>
        </>
      ) : null}

      {section.type === "stats" ? (
        <>
          <Heading data={section.data} patch={patchData} />
          <SortableList<StatItem>
            label="Numbers"
            items={section.data.items}
            onChange={(items) => patchData({ items })}
            itemNoun="number"
            createItem={() => ({
              id: newId("stat"),
              number: "",
              label: "",
              detail: "",
            })}
            summary={(item) => ({
              title: [item.number, item.label].filter(Boolean).join(" "),
              subtitle: item.detail,
            })}
            removeCopy={removeCopy("number", "Stats")}
            renderFields={(item, patch) => (
              <>
                <Field
                  label="Number"
                  hint="Shown large, e.g. 120+ or 15 years."
                >
                  <TextInput
                    value={item.number}
                    onChange={(number) => patch({ number })}
                    placeholder="e.g. 120+"
                  />
                </Field>
                <Field label="Label">
                  <TextInput
                    value={item.label}
                    onChange={(label) => patch({ label })}
                    placeholder="e.g. Projects completed"
                  />
                </Field>
                <Field label="Extra detail (optional)">
                  <TextInput
                    value={item.detail}
                    onChange={(detail) => patch({ detail })}
                    placeholder="e.g. Across Addis Ababa and Oromia"
                  />
                </Field>
              </>
            )}
          />
        </>
      ) : null}

      {section.type === "gallery" ? (
        <>
          <Heading data={section.data} patch={patchData} />
          <label className="flex items-center gap-2 text-sm text-cream">
            <input
              type="checkbox"
              checked={section.data.autoplay}
              onChange={(e) => patchData({ autoplay: e.target.checked })}
            />
            Change photo automatically every 5 seconds
          </label>
          <SortableList<GalleryImage>
            label="Photos"
            items={section.data.images}
            onChange={(images) => patchData({ images })}
            itemNoun="photo"
            emptyText="No photos yet. Add some below."
            addSlot={
              <ImageAddButton
                label="+ Add photos"
                onAdd={(urls) =>
                  patchData({
                    images: [
                      ...section.data.images,
                      ...urls.map((src) => ({
                        id: newId("img"),
                        src,
                        alt: "",
                      })),
                    ],
                  })
                }
              />
            }
            summary={(img, index) => ({
              title: img.alt?.trim() || `Photo ${index + 1}`,
              image: img.src,
            })}
            removeCopy={removeCopy("photo", "the gallery")}
            renderFields={(img, patch) => (
              <ImageUploadField
                label="Photo"
                value={img.src}
                onChange={(src) => patch({ src })}
                removable={false}
                alt={img.alt}
                onAltChange={(alt) => patch({ alt })}
              />
            )}
          />
        </>
      ) : null}

      {section.type === "clientsMarquee" ? (
        <>
          <Heading data={section.data} patch={patchData} />
          <Field label="Sliding direction">
            <select
              className={inputClass}
              value={section.data.direction}
              onChange={(e) =>
                patchData({
                  direction: e.target.value === "ltr" ? "ltr" : "rtl",
                })
              }
            >
              <option value="rtl">Right to left</option>
              <option value="ltr">Left to right</option>
            </select>
          </Field>
          <SortableList<ClientLogo>
            label="Client logos"
            items={section.data.logos}
            onChange={(logos) => patchData({ logos })}
            itemNoun="logo"
            emptyText="No logos yet. Add some below."
            addSlot={
              <ImageAddButton
                label="+ Add logos"
                onAdd={(urls) =>
                  patchData({
                    logos: [
                      ...section.data.logos,
                      ...urls.map((image) => ({
                        id: newId("logo"),
                        image,
                        name: "",
                      })),
                    ],
                  })
                }
              />
            }
            summary={(logo, index) => ({
              title: logo.name?.trim() || `Logo ${index + 1}`,
              image: logo.image,
            })}
            removeCopy={removeCopy("logo", "the client logos")}
            renderFields={(logo, patch) => (
              <>
                <Field
                  label="Client name"
                  hint="Read aloud to blind visitors and used by Google."
                >
                  <TextInput
                    value={logo.name}
                    onChange={(name) => patch({ name })}
                    placeholder="e.g. Awash Bank"
                  />
                </Field>
                <ImageUploadField
                  label="Logo"
                  value={logo.image}
                  onChange={(image) => patch({ image })}
                  removable={false}
                />
              </>
            )}
          />
        </>
      ) : null}

      {section.type === "testimonials" ? (
        <>
          <Heading data={section.data} patch={patchData} intro />
          <SortableList<TestimonialItem>
            label="Testimonials"
            items={section.data.items}
            onChange={(items) => patchData({ items })}
            itemNoun="testimonial"
            createItem={() => ({
              id: newId("t"),
              quote: "",
              name: "",
              role: "",
              company: "",
            })}
            summary={(item) => ({
              title: item.name,
              subtitle: item.quote,
              image: item.photo,
            })}
            removeCopy={removeCopy("testimonial", "Testimonials")}
            renderFields={(item, patch) => (
              <>
                <Field label="Quote" hint={LINE_BREAK_HINT}>
                  <TextArea
                    value={item.quote}
                    onChange={(quote) => patch({ quote })}
                    placeholder="What the client said about working with you"
                  />
                </Field>
                <Field label="Name">
                  <TextInput
                    value={item.name}
                    onChange={(name) => patch({ name })}
                    placeholder="e.g. Abebe Kebede"
                  />
                </Field>
                <Field label="Role (optional)">
                  <TextInput
                    value={item.role}
                    onChange={(role) => patch({ role })}
                    placeholder="e.g. Project Manager"
                  />
                </Field>
                <Field label="Company (optional)">
                  <TextInput
                    value={item.company}
                    onChange={(company) => patch({ company })}
                    placeholder="e.g. Awash Bank"
                  />
                </Field>
                <ImageUploadField
                  label="Photo (optional)"
                  value={item.photo || ""}
                  onChange={(photo) => patch({ photo })}
                  removeEffect="No photo will be shown on the card."
                />
              </>
            )}
          />
        </>
      ) : null}

      {section.type === "recognition" ? (
        <>
          <Heading data={section.data} patch={patchData} intro />
          <Field
            label="“Presented to” wording"
            hint="Shown before the recipient's name on each certificate."
          >
            <TextInput
              value={section.data.presentedToLabel}
              onChange={(presentedToLabel) => patchData({ presentedToLabel })}
              placeholder="e.g. Presented to"
            />
          </Field>
          <SortableList<CertificateItem>
            label="Certificates"
            items={section.data.items}
            onChange={(items) => patchData({ items })}
            itemNoun="certificate"
            createItem={() => ({
              id: newId("cert"),
              title: "",
              issuer: "",
              recipient: "",
              summary: "",
              highlights: [],
              image: "",
            })}
            summary={(item) => ({
              title: item.title,
              subtitle: item.issuer,
              image: item.image,
            })}
            removeCopy={removeCopy("certificate", "Recognition")}
            renderFields={(item, patch) => (
              <>
                <Field label="Certificate name">
                  <TextInput
                    value={item.title}
                    onChange={(title) => patch({ title })}
                    placeholder="e.g. Certificate of Appreciation"
                  />
                </Field>
                <Field label="Issued by">
                  <TextInput
                    value={item.issuer}
                    onChange={(issuer) => patch({ issuer })}
                    placeholder="e.g. United Nations Office for Project Services"
                  />
                </Field>
                <Field
                  label="Presented to"
                  hint="Leave empty to hide the “Presented to” line."
                >
                  <TextInput
                    value={item.recipient}
                    onChange={(recipient) => patch({ recipient })}
                    placeholder="e.g. Taologos Construction"
                  />
                </Field>
                <Field
                  label="Project"
                  hint="Shown with an orange line beside it."
                >
                  <TextInput
                    value={item.projectLabel}
                    onChange={(projectLabel) => patch({ projectLabel })}
                    placeholder="e.g. UN Office Building Assessment — Addis Ababa"
                  />
                </Field>
                <Field label="Text" hint={LINE_BREAK_HINT}>
                  <TextArea
                    value={item.summary}
                    onChange={(summary) => patch({ summary })}
                    rows={4}
                    placeholder="What the certificate was awarded for"
                  />
                </Field>
                <StringList
                  label="Bullet points"
                  items={item.highlights}
                  onChange={(highlights) => patch({ highlights })}
                  itemNoun="bullet point"
                  placeholder="e.g. Selective demolition for structural testing"
                  from="this certificate"
                />
                <ImageUploadField
                  label="Certificate scan"
                  value={item.image}
                  onChange={(image) => patch({ image })}
                  removeEffect="The certificate will be shown without a picture."
                  alt={item.imageAlt}
                  onAltChange={(imageAlt) => patch({ imageAlt })}
                  altPlaceholder="e.g. Signed certificate of appreciation from UNOPS"
                />
              </>
            )}
          />
        </>
      ) : null}

      {section.type === "team" ? (
        <>
          <Heading data={section.data} patch={patchData} intro />
          <SortableList<TeamMember>
            label="Team members"
            items={section.data.members}
            onChange={(members) => patchData({ members })}
            itemNoun="team member"
            createItem={() => ({ id: newId("m"), name: "", role: "", bio: "" })}
            summary={(member) => ({
              title: member.name,
              subtitle: member.role,
              image: member.photo,
            })}
            removeCopy={removeCopy("team member", "the Team section")}
            renderFields={(member, patch) => (
              <>
                <Field label="Name">
                  <TextInput
                    value={member.name}
                    onChange={(name) => patch({ name })}
                    placeholder="e.g. Binyam Tesfaye"
                  />
                </Field>
                <Field label="Role" hint="Shown under the name on the card.">
                  <TextInput
                    value={member.role}
                    onChange={(role) => patch({ role })}
                    placeholder="e.g. Site Engineer"
                  />
                </Field>
                <Field label="Short bio (optional)" hint={LINE_BREAK_HINT}>
                  <TextArea
                    value={member.bio}
                    onChange={(bio) => patch({ bio })}
                    placeholder="One or two sentences about their experience"
                  />
                </Field>
                <ImageUploadField
                  label="Photo"
                  value={member.photo || ""}
                  onChange={(photo) => patch({ photo })}
                  removeEffect="The card will show their initials instead."
                />
              </>
            )}
          />
        </>
      ) : null}

      {canDelete && onDelete && !drilledIn ? (
        <button
          type="button"
          className="edit-btn-danger-solid mt-6 w-full rounded-sm px-3 py-3 text-sm font-semibold"
          onClick={onDelete}
        >
          Remove the whole section
        </button>
      ) : null}
    </div>
  );
}

/** A reorderable list of one-line texts (stored as plain strings). */
function StringList({
  label,
  hint,
  items,
  onChange,
  itemNoun,
  placeholder,
  from,
}: {
  label: string;
  hint?: string;
  items: string[];
  onChange: (items: string[]) => void;
  itemNoun: string;
  placeholder?: string;
  from: string;
}) {
  const [ids, setIds] = useState(() => items.map(() => newId("line")));
  let rowIds = ids;
  if (ids.length !== items.length) {
    rowIds = items.map((_, i) => ids[i] ?? newId("line"));
    setIds(rowIds);
  }
  const rows = items.map((text, i) => ({ id: rowIds[i], text }));

  return (
    <SortableList<{ id: string; text: string }>
      label={label}
      hint={hint}
      inline
      items={rows}
      onChange={(next) => {
        setIds(next.map((row) => row.id));
        onChange(next.map((row) => row.text));
      }}
      itemNoun={itemNoun}
      createItem={() => ({ id: newId("line"), text: "" })}
      summary={(row) => ({ title: row.text })}
      removeCopy={removeCopy(itemNoun, from)}
      renderFields={(row, patch) => (
        <TextInput
          value={row.text}
          onChange={(text) => patch({ text })}
          placeholder={placeholder}
          aria-label={itemNoun}
        />
      )}
    />
  );
}
