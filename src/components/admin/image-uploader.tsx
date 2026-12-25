"use client";

import Image from "next/image";
import { useId, useState, type ChangeEvent } from "react";

type Props = {
  label: string;
  images: string[];
  onChange: (images: string[]) => void;
  max: number;
  error?: string;
  hint?: string;
};

/** Uploads through the admin upload route. The server re-checks type and size. */
export function ImageUploader({ label, images, onChange, max, error, hint }: Props) {
  const inputId = useId();
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const full = images.length >= max;

  async function onFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setUploadError(null);
    setUploading(true);
    try {
      const body = new FormData();
      body.append("file", file);
      const response = await fetch("/api/admin/uploads", { method: "POST", body });
      const data = (await response.json()) as { url?: string; message?: string };
      if (!response.ok || !data.url) {
        setUploadError(data.message ?? "The image could not be uploaded. Try another file.");
        return;
      }
      onChange(max === 1 ? [data.url] : [...images, data.url]);
    } catch {
      setUploadError("The upload failed. Check your connection and try again.");
    } finally {
      setUploading(false);
    }
  }

  function makeMain(index: number) {
    const next = [...images];
    const [picked] = next.splice(index, 1);
    if (picked) next.unshift(picked);
    onChange(next);
  }

  const message = uploadError ?? error;

  return (
    <div className="grid gap-2">
      <p id={`${inputId}-label`} className="text-ink text-sm font-semibold">
        {label}
      </p>
      {images.length > 0 ? (
        <ul className="flex flex-wrap gap-3" aria-labelledby={`${inputId}-label`}>
          {images.map((url, index) => (
            <li key={url} className="grid w-28 gap-1">
              <Image
                src={url}
                alt={`${label} ${index + 1}${index === 0 ? " (main image)" : ""}`}
                width={112}
                height={140}
                unoptimized
                className="rounded-control border-divider h-35 w-28 border object-cover"
              />
              <div className="flex gap-1">
                {index > 0 && max > 1 ? (
                  <button
                    type="button"
                    onClick={() => makeMain(index)}
                    className="text-primary min-h-11 text-xs font-semibold underline"
                  >
                    Make main
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => onChange(images.filter((_, i) => i !== index))}
                  className="text-danger min-h-11 text-xs font-semibold underline"
                >
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : null}
      <div>
        <input
          id={inputId}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={onFile}
          disabled={uploading || full}
          aria-describedby={message ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined}
          className="text-ink file:border-line file:rounded-control file:bg-white file:px-4 file:py-2 file:text-sm file:font-semibold disabled:opacity-50"
        />
        {hint ? (
          <p id={`${inputId}-hint`} className="text-muted mt-1 text-sm">
            {hint}
          </p>
        ) : null}
        {uploading ? <p className="text-muted mt-1 text-sm">Uploading…</p> : null}
        {full ? <p className="text-muted mt-1 text-sm">Remove an image to add another.</p> : null}
        {message ? (
          <p
            id={`${inputId}-error`}
            role="alert"
            className="text-danger mt-1 text-sm font-semibold"
          >
            {message}
          </p>
        ) : null}
      </div>
    </div>
  );
}
