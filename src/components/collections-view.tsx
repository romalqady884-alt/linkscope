"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "./icons";
import { Modal } from "./modal";
import { useToast } from "./toast";
import { TAG_COLORS } from "@/lib/constants";

type Collection = { id: string; name: string; description: string | null; color: string; linkCount: number };
type Tag = { id: string; name: string; color: string; linkCount: number };

export function CollectionsView({ initial }: { initial: Collection[] }) {
  const router = useRouter();
  const toast = useToast();
  const [collections, setCollections] = useState(initial);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Collection | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState(TAG_COLORS[0]);
  const [saving, setSaving] = useState(false);

  function openCreate() {
    setEditing(null);
    setName("");
    setDescription("");
    setColor(TAG_COLORS[0]);
    setOpen(true);
  }

  function openEdit(collection: Collection) {
    setEditing(collection);
    setName(collection.name);
    setDescription(collection.description ?? "");
    setColor(collection.color);
    setOpen(true);
  }

  async function save() {
    setSaving(true);
    const response = await fetch(editing ? `/api/collections/${editing.id}` : "/api/collections", {
      method: editing ? "PATCH" : "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name, description, color }),
    });
    const data = await response.json();
    setSaving(false);

    if (!response.ok) {
      toast.push(data.error ?? "Could not save the collection", "error");
      return;
    }
    toast.push(editing ? "Collection updated" : "Collection created", "success");
    setOpen(false);
    router.refresh();
    // Refresh the local list without a full page reload.
    const list = await fetch("/api/collections").then((r) => r.json());
    if (list.collections) setCollections(list.collections);
  }

  async function remove(collection: Collection) {
    if (!window.confirm(`Delete "${collection.name}"? Links inside it are kept.`)) return;
    const response = await fetch(`/api/collections/${collection.id}`, { method: "DELETE" });
    if (!response.ok) {
      toast.push("Could not delete the collection", "error");
      return;
    }
    setCollections((current) => current.filter((item) => item.id !== collection.id));
    toast.push("Collection deleted", "info");
    router.refresh();
  }

  return (
    <>
      <div className="flex justify-end">
        <button onClick={openCreate} className="btn-primary">
          <Icon name="plus" /> New collection
        </button>
      </div>

      {collections.length === 0 ? (
        <div className="card px-5 py-14 text-center">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-brandsoft text-brand">
            <Icon name="folder" size={22} />
          </div>
          <h3 className="mt-3 font-medium">No collections yet</h3>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted">
            Collections group links by project, client or campaign, so filters stay useful as the list grows.
          </p>
          <button onClick={openCreate} className="btn-primary mt-4">
            <Icon name="plus" /> Create a collection
          </button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {collections.map((collection) => (
            <div key={collection.id} className="card-pad rise">
              <div className="flex items-start justify-between">
                <span className="grid h-9 w-9 place-items-center rounded-xl" style={{ background: `${collection.color}1a`, color: collection.color }}>
                  <Icon name="folder" size={16} />
                </span>
                <div className="flex gap-1">
                  <button onClick={() => openEdit(collection)} className="btn-ghost btn-sm" title="Edit">
                    <Icon name="edit" />
                  </button>
                  <button onClick={() => remove(collection)} className="btn-danger btn-sm" title="Delete">
                    <Icon name="trash" />
                  </button>
                </div>
              </div>
              <h3 className="mt-3 font-medium">{collection.name}</h3>
              <p className="mt-1 line-clamp-2 min-h-8 text-sm text-muted">{collection.description || "No description"}</p>
              <div className="mt-3 flex items-center justify-between text-xs">
                <span className="text-muted">{collection.linkCount} links</span>
                <Link href={`/dashboard/links?collectionId=${collection.id}`} className="text-brand hover:underline">
                  View links →
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? "Edit collection" : "New collection"}>
        <div className="space-y-4">
          <div>
            <label className="label" htmlFor="collection-name">
              Name
            </label>
            <input
              id="collection-name"
              className="input"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Marketing campaign"
            />
          </div>
          <div>
            <label className="label" htmlFor="collection-description">
              Description
            </label>
            <textarea
              id="collection-description"
              className="input min-h-20"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Optional"
            />
          </div>
          <div>
            <span className="label">Colour</span>
            <div className="flex gap-2">
              {TAG_COLORS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setColor(item)}
                  className={`h-8 w-8 rounded-full border-2 transition ${color === item ? "border-text" : "border-transparent"}`}
                  style={{ background: item }}
                  aria-label={`Use colour ${item}`}
                />
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setOpen(false)} className="btn-ghost">
              Cancel
            </button>
            <button onClick={save} disabled={saving || name.trim().length < 2} className="btn-primary">
              {saving ? "Saving…" : "Save"}
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}

export function TagsPanel({ initial }: { initial: Tag[] }) {
  const toast = useToast();
  const [tags, setTags] = useState(initial);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  async function add() {
    if (!name.trim()) return;
    setBusy(true);
    const response = await fetch("/api/tags", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name }),
    });
    const data = await response.json();
    setBusy(false);
    if (!response.ok) {
      toast.push(data.error ?? "Could not add the tag", "error");
      return;
    }
    setTags((current) =>
      current.some((t) => t.id === data.tag.id)
        ? current
        : [...current, { ...data.tag, linkCount: 0 }].sort((a, b) => a.name.localeCompare(b.name)),
    );
    setName("");
    toast.push("Tag added", "success");
  }

  async function remove(tag: Tag) {
    const response = await fetch(`/api/tags/${tag.id}`, { method: "DELETE" });
    if (!response.ok) {
      toast.push("Could not delete the tag", "error");
      return;
    }
    setTags((current) => current.filter((t) => t.id !== tag.id));
  }

  return (
    <div className="card-pad">
      <h2 className="font-semibold">Tags</h2>
      <p className="mt-1 text-sm text-muted">Tags cut across collections: use them for status, client or topic.</p>

      <div className="mt-4 flex gap-2">
        <input
          className="input"
          placeholder="New tag name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") add();
          }}
        />
        <button onClick={add} disabled={busy} className="btn-primary shrink-0">
          Add
        </button>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {tags.length === 0 && <p className="text-sm text-muted">No tags yet.</p>}
        {tags.map((tag) => (
          <span key={tag.id} className="badge gap-1.5" style={{ background: `${tag.color}1a`, color: tag.color }}>
            #{tag.name}
            <span className="opacity-60">{tag.linkCount}</span>
            <button onClick={() => remove(tag)} aria-label={`Delete tag ${tag.name}`} className="opacity-60 hover:opacity-100">
              <Icon name="x" size={11} />
            </button>
          </span>
        ))}
      </div>
    </div>
  );
}
