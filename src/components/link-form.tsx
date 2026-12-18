"use client";

import { useState } from "react";
import type { SerializedLink } from "@/lib/links";

export type LinkPayload = {
  url: string;
  slug?: string;
  title?: string;
  description?: string;
  notes?: string;
  collectionId?: string;
  tags?: string[];
  isActive?: boolean;
};

type Option = { id: string; name: string; color?: string };

export function LinkForm({
  link,
  collections,
  onSubmit,
  onCancel,
  submitLabel = "Save link",
}: {
  link?: SerializedLink;
  collections: Option[];
  onSubmit: (payload: LinkPayload) => Promise<void>;
  onCancel: () => void;
  submitLabel?: string;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tags, setTags] = useState((link?.tags ?? []).map((t) => t.name).join(", "));
  const [isActive, setIsActive] = useState(link?.isActive ?? true);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSaving(true);

    const data = new FormData(event.currentTarget);
    const payload: LinkPayload = {
      url: String(data.get("url") ?? "").trim(),
      slug: String(data.get("slug") ?? "").trim() || undefined,
      title: String(data.get("title") ?? "").trim(),
      description: String(data.get("description") ?? "").trim(),
      notes: String(data.get("notes") ?? "").trim(),
      collectionId: String(data.get("collectionId") ?? ""),
      tags: tags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      isActive,
    };

    try {
      await onSubmit(payload);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the link");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="label" htmlFor="url">
          Destination URL *
        </label>
        <input
          id="url"
          name="url"
          className="input font-mono text-xs"
          placeholder="https://example.com/a/long/page"
          defaultValue={link?.url}
          required
          autoFocus
        />
        <p className="mt-1 text-xs text-muted">We fetch the title and preview image from this page.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="slug">
            Short code
          </label>
          <input
            id="slug"
            name="slug"
            className="input font-mono text-xs"
            placeholder="my-launch"
            defaultValue={link?.slug}
          />
          <p className="mt-1 text-xs text-muted">Leave empty to generate one.</p>
        </div>
        <div>
          <label className="label" htmlFor="collectionId">
            Collection
          </label>
          <select id="collectionId" name="collectionId" className="input" defaultValue={link?.collection?.id ?? ""}>
            <option value="">No collection</option>
            {collections.map((collection) => (
              <option key={collection.id} value={collection.id}>
                {collection.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="label" htmlFor="title">
          Title
        </label>
        <input
          id="title"
          name="title"
          className="input"
          placeholder="Filled automatically from the page"
          defaultValue={link?.title ?? ""}
        />
      </div>

      <div>
        <label className="label" htmlFor="description">
          Description
        </label>
        <textarea
          id="description"
          name="description"
          className="input min-h-20"
          placeholder="Optional short description"
          defaultValue={link?.description ?? ""}
        />
      </div>

      <div>
        <label className="label" htmlFor="tags">
          Tags
        </label>
        <input
          id="tags"
          name="tags"
          className="input"
          placeholder="design, docs, work"
          value={tags}
          onChange={(event) => setTags(event.target.value)}
        />
        <p className="mt-1 text-xs text-muted">Separate tags with commas.</p>
      </div>

      <div>
        <label className="label" htmlFor="notes">
          Private notes
        </label>
        <textarea
          id="notes"
          name="notes"
          className="input min-h-16"
          placeholder="Only you can see this"
          defaultValue={link?.notes ?? ""}
        />
      </div>

      {link && (
        <label className="flex items-center gap-2.5 rounded-xl border bg-panel2 px-3 py-2.5 text-sm">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(event) => setIsActive(event.target.checked)}
            className="h-4 w-4 accent-[var(--brand)]"
          />
          Link is active (turn off to stop the short link from redirecting)
        </label>
      )}

      {error && (
        <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-600 dark:text-rose-400">
          {error}
        </p>
      )}

      <div className="flex justify-end gap-2 pt-1">
        <button type="button" onClick={onCancel} className="btn-ghost">
          Cancel
        </button>
        <button type="submit" className="btn-primary" disabled={saving}>
          {saving ? "Saving…" : submitLabel}
        </button>
      </div>
    </form>
  );
}
