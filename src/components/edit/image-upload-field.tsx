"use client";

import { useRef, useState } from "react";
import { useEditActions } from "@/components/edit/edit-actions";
import { Field, TextInput } from "@/components/edit/fields";
import { uploadErrorMessage, uploadImage } from "@/lib/edit-image";

type Props = {
  label: string;
  value: string;
  onChange: (url: string) => void;
  hint?: string;
  /** Shown in the remove confirmation: what the site shows without this image. */
  removeEffect?: string;
  /** Hide the "Remove image" button (e.g. a gallery item, which is removed as a whole). */
  removable?: boolean;
  alt?: string;
  onAltChange?: (alt: string) => void;
  altPlaceholder?: string;
};

const STAGE_TEXT = {
  preparing: "Preparing photo…",
  uploading: "Uploading…",
} as const;

export function ImageUploadField({
  label,
  value,
  onChange,
  hint,
  removeEffect = "The image will be removed from the site.",
  removable = true,
  alt,
  onAltChange,
  altPlaceholder = "e.g. Finished apartment building in Bole",
}: Props) {
  const { removeWithUndo } = useEditActions();
  const inputRef = useRef<HTMLInputElement>(null);
  const [stage, setStage] = useState<"preparing" | "uploading" | null>(null);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);

  async function upload(file: File) {
    setError("");
    try {
      const url = await uploadImage(file, setStage);
      onChange(url);
    } catch (err) {
      setError(uploadErrorMessage(err));
    } finally {
      setStage(null);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function remove() {
    void removeWithUndo({
      title: "Remove this image?",
      description: `${removeEffect} You can undo for a few seconds after.`,
      confirmLabel: "Remove image",
      toastMessage: "Image removed.",
      apply: () => onChange(""),
    });
  }

  return (
    <div className="space-y-3">
      <div>
        <p className="text-sm text-muted">{label}</p>
        <div
          className={`mt-1.5 border border-dashed p-3 text-center transition ${
            dragging ? "border-accent bg-accent/10" : "border-line"
          }`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const file = e.dataTransfer.files?.[0];
            if (file) void upload(file);
          }}
        >
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={value}
              alt=""
              className="mx-auto mb-3 max-h-32 object-contain"
            />
          ) : null}
          <p className="text-xs text-muted" aria-live="polite">
            {stage
              ? STAGE_TEXT[stage]
              : value
                ? "Drag a new image here to replace it"
                : "Upload or drag an image here"}
          </p>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              className="edit-btn rounded-sm border border-line px-3 py-1.5 text-xs text-cream disabled:opacity-50"
              onClick={() => inputRef.current?.click()}
              disabled={Boolean(stage)}
            >
              {value ? "Replace image" : "Choose image"}
            </button>
            {value && removable ? (
              <button
                type="button"
                className="edit-btn rounded-sm border border-danger-base/50 px-3 py-1.5 text-xs text-danger disabled:opacity-50"
                onClick={remove}
                disabled={Boolean(stage)}
              >
                Remove image
              </button>
            ) : null}
          </div>
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void upload(file);
            }}
          />
        </div>
        {error ? (
          <p role="alert" className="mt-1.5 text-xs text-danger">
            {error}
          </p>
        ) : null}
        {hint ? (
          <p className="mt-1 text-xs leading-snug text-muted">{hint}</p>
        ) : null}
      </div>
      {onAltChange && value ? (
        <Field
          label="Image description (optional)"
          hint="Read aloud to blind visitors and used by Google image search. Describe what's in the picture."
        >
          <TextInput
            value={alt}
            onChange={onAltChange}
            placeholder={altPlaceholder}
          />
        </Field>
      ) : null}
    </div>
  );
}

/** "+ Add photos" button that uploads one or more images and hands back their URLs. */
export function ImageAddButton({
  label,
  onAdd,
}: {
  label: string;
  onAdd: (urls: string[]) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);

  async function uploadAll(files: File[]) {
    setError("");
    const urls: string[] = [];
    const failures: string[] = [];
    for (const [index, file] of files.entries()) {
      try {
        urls.push(
          await uploadImage(file, (stage) =>
            setStatus(
              `${STAGE_TEXT[stage]}${files.length > 1 ? ` (${index + 1} of ${files.length})` : ""}`,
            ),
          ),
        );
      } catch (err) {
        failures.push(
          files.length > 1
            ? `${file.name}: ${uploadErrorMessage(err)}`
            : uploadErrorMessage(err),
        );
      }
    }
    setStatus("");
    if (inputRef.current) inputRef.current.value = "";
    if (urls.length) onAdd(urls);
    if (failures.length) setError(failures.join("\n"));
  }

  return (
    <div>
      <button
        type="button"
        disabled={Boolean(status)}
        className={`edit-btn w-full rounded-sm border border-dashed px-3 py-2.5 text-sm font-semibold transition disabled:opacity-60 ${
          dragging
            ? "border-accent bg-accent/10 text-accent-ink"
            : "border-accent/50 text-accent-ink hover:bg-accent/10"
        }`}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const files = [...(e.dataTransfer.files ?? [])];
          if (files.length) void uploadAll(files);
        }}
      >
        {status || label}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          const files = [...(e.target.files ?? [])];
          if (files.length) void uploadAll(files);
        }}
      />
      <p className="mt-1 text-xs text-muted">
        You can choose several images at once, or drag them onto the button.
      </p>
      {error ? (
        <p
          role="alert"
          className="mt-1.5 whitespace-pre-line text-xs text-danger"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}
