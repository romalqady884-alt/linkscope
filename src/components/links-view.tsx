"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { SerializedLink } from "@/lib/links";
import { displayUrl, formatDate } from "@/lib/format";
import { Icon } from "./icons";
import { Modal } from "./modal";
import { LinkForm, type LinkPayload } from "./link-form";
import { StatusBadge } from "./status-badge";
import { useToast } from "./toast";

type Option = { id: string; name: string; color?: string };
type Pagination = { page: number; limit: number; total: number; pages: number };

export function LinksView({
  initialLinks,
  initialPagination,
  collections,
  tags,
}: {
  initialLinks: SerializedLink[];
  initialPagination: Pagination;
  collections: Option[];
  tags: Option[];
}) {
  const toast = useToast();
  const [links, setLinks] = useState(initialLinks);
  const [pagination, setPagination] = useState(initialPagination);
  const [loading, setLoading] = useState(false);

  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [collectionId, setCollectionId] = useState("");
  const [tag, setTag] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);

  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<SerializedLink | null>(null);
  const [qrFor, setQrFor] = useState<SerializedLink | null>(null);
  const [qrData, setQrData] = useState<string | null>(null);
  const [checkingId, setCheckingId] = useState<string | null>(null);

  const firstRender = useRef(true);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: "10", sort });
    if (query) params.set("q", query);
    if (status) params.set("status", status);
    if (collectionId) params.set("collectionId", collectionId);
    if (tag) params.set("tag", tag);

    try {
      const response = await fetch(`/api/links?${params.toString()}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not load links");
      setLinks(data.links);
      setPagination(data.pagination);
    } catch (error) {
      toast.push(error instanceof Error ? error.message : "Could not load links", "error");
    } finally {
      setLoading(false);
    }
  }, [page, sort, query, status, collectionId, tag, toast]);

  // Reload whenever a filter changes. The search box is debounced by 300 ms.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const timer = setTimeout(load, query ? 300 : 0);
    return () => clearTimeout(timer);
  }, [load, query]);

  async function createLink(payload: LinkPayload) {
    const response = await fetch("/api/links", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error ?? "Could not create the link");

    toast.push("Link created. Preview and health check are running.", "success");
    setCreating(false);
    setPage(1);
    await load();
  }

  async function updateLink(id: string, payload: LinkPayload) {
    const response = await fetch(`/api/links/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error ?? "Could not update the link");

    toast.push("Link updated", "success");
    setEditing(null);
    await load();
  }

  async function deleteLink(link: SerializedLink) {
    if (!window.confirm(`Delete "${link.title ?? link.slug}"? Its click history will be removed too.`)) return;

    const response = await fetch(`/api/links/${link.id}`, { method: "DELETE" });
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      toast.push(data.error ?? "Could not delete the link", "error");
      return;
    }
    toast.push("Link deleted", "info");
    await load();
  }

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast.push("Short link copied", "success");
    } catch {
      toast.push("Could not copy. Copy it manually.", "error");
    }
  }

  async function checkNow(link: SerializedLink) {
    setCheckingId(link.id);
    try {
      const response = await fetch(`/api/links/${link.id}/check`, { method: "POST" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Check failed");
      toast.push(
        data.result.statusCode ? `Checked: HTTP ${data.result.statusCode}` : `Check failed: ${data.result.error}`,
        data.result.ok ? "success" : "error",
      );
      await load();
    } catch (error) {
      toast.push(error instanceof Error ? error.message : "Check failed", "error");
    } finally {
      setCheckingId(null);
    }
  }

  async function openQr(link: SerializedLink) {
    setQrFor(link);
    setQrData(null);
    const response = await fetch(`/api/links/${link.id}/qr`);
    const data = await response.json();
    if (response.ok) setQrData(data.dataUrl);
  }

  const filtersActive = Boolean(query || status || collectionId || tag);

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">
            <Icon name="search" size={15} />
          </span>
          <input
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(1);
            }}
            placeholder="Search title, URL or short code…"
            className="input pl-9"
            aria-label="Search links"
          />
        </div>
        <button onClick={() => setCreating(true)} className="btn-primary shrink-0">
          <Icon name="plus" />
          New link
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        <select
          value={status}
          onChange={(event) => {
            setStatus(event.target.value);
            setPage(1);
          }}
          className="input w-auto py-2 text-xs"
          aria-label="Filter by status"
        >
          <option value="">All statuses</option>
          <option value="HEALTHY">Healthy</option>
          <option value="REDIRECT">Redirect</option>
          <option value="BROKEN">Broken</option>
          <option value="UNKNOWN">Not checked</option>
        </select>

        <select
          value={collectionId}
          onChange={(event) => {
            setCollectionId(event.target.value);
            setPage(1);
          }}
          className="input w-auto py-2 text-xs"
          aria-label="Filter by collection"
        >
          <option value="">All collections</option>
          <option value="none">No collection</option>
          {collections.map((collection) => (
            <option key={collection.id} value={collection.id}>
              {collection.name}
            </option>
          ))}
        </select>

        <select
          value={tag}
          onChange={(event) => {
            setTag(event.target.value);
            setPage(1);
          }}
          className="input w-auto py-2 text-xs"
          aria-label="Filter by tag"
        >
          <option value="">All tags</option>
          {tags.map((item) => (
            <option key={item.id} value={item.name}>
              #{item.name}
            </option>
          ))}
        </select>

        <select
          value={sort}
          onChange={(event) => {
            setSort(event.target.value);
            setPage(1);
          }}
          className="input w-auto py-2 text-xs"
          aria-label="Sort"
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="clicks">Most clicks</option>
          <option value="title">Title A-Z</option>
          <option value="checked">Recently checked</option>
        </select>

        {filtersActive && (
          <button
            onClick={() => {
              setQuery("");
              setStatus("");
              setCollectionId("");
              setTag("");
              setPage(1);
            }}
            className="btn-ghost btn-sm"
          >
            Clear filters
          </button>
        )}
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        {loading && links.length === 0 ? (
          <div className="space-y-3 p-5">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="skeleton h-12 w-full" />
            ))}
          </div>
        ) : links.length === 0 ? (
          <div className="px-5 py-14 text-center">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-brandsoft text-brand">
              <Icon name="link" size={22} />
            </div>
            <h3 className="mt-3 font-medium">{filtersActive ? "No links match these filters" : "No links yet"}</h3>
            <p className="mx-auto mt-1 max-w-sm text-sm text-muted">
              {filtersActive
                ? "Try clearing the filters or searching for something else."
                : "Paste any URL and LinkScope will shorten it, grab a preview and start watching its health."}
            </p>
            {!filtersActive && (
              <button onClick={() => setCreating(true)} className="btn-primary mt-4">
                <Icon name="plus" />
                Create your first link
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full">
                <thead className="border-b bg-panel2">
                  <tr>
                    <th className="th">Link</th>
                    <th className="th">Short URL</th>
                    <th className="th">Status</th>
                    <th className="th">Clicks</th>
                    <th className="th">Created</th>
                    <th className="th text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {links.map((link) => (
                    <tr key={link.id} className="border-b last:border-0 hover:bg-panel2/60">
                      <td className="td max-w-[280px]">
                        <Link href={`/dashboard/links/${link.id}`} className="flex items-start gap-2.5">
                          <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center overflow-hidden rounded-lg border bg-panel2">
                            {link.faviconUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={link.faviconUrl} alt="" className="h-4 w-4" />
                            ) : (
                              <Icon name="link" size={14} />
                            )}
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate font-medium">{link.title || link.slug}</span>
                            <span className="block truncate text-xs text-muted">{displayUrl(link.url, 48)}</span>
                            {link.collection && (
                              <span className="mt-1 inline-flex items-center gap-1 text-[11px] text-muted">
                                <span
                                  className="h-1.5 w-1.5 rounded-full"
                                  style={{ background: link.collection.color }}
                                />
                                {link.collection.name}
                              </span>
                            )}
                          </span>
                        </Link>
                      </td>
                      <td className="td">
                        <button
                          onClick={() => copy(link.shortUrl)}
                          className="inline-flex items-center gap-1.5 font-mono text-xs text-brand hover:underline"
                          title="Copy short link"
                        >
                          /s/{link.slug}
                          <Icon name="copy" size={12} />
                        </button>
                      </td>
                      <td className="td">
                        <StatusBadge status={link.status} code={link.lastStatusCode} />
                      </td>
                      <td className="td font-medium">{link.clickCount}</td>
                      <td className="td text-xs text-muted">{formatDate(link.createdAt)}</td>
                      <td className="td">
                        <div className="flex justify-end gap-1">
                          <button onClick={() => openQr(link)} className="btn-ghost btn-sm" title="QR code">
                            <Icon name="qr" />
                          </button>
                          <button
                            onClick={() => checkNow(link)}
                            className="btn-ghost btn-sm"
                            title="Check now"
                            disabled={checkingId === link.id}
                          >
                            <Icon name="refresh" className={checkingId === link.id ? "animate-spin" : ""} />
                          </button>
                          <button onClick={() => setEditing(link)} className="btn-ghost btn-sm" title="Edit">
                            <Icon name="edit" />
                          </button>
                          <button onClick={() => deleteLink(link)} className="btn-danger btn-sm" title="Delete">
                            <Icon name="trash" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <ul className="divide-y md:hidden">
              {links.map((link) => (
                <li key={link.id} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <Link href={`/dashboard/links/${link.id}`} className="min-w-0">
                      <p className="truncate font-medium">{link.title || link.slug}</p>
                      <p className="truncate text-xs text-muted">{displayUrl(link.url, 40)}</p>
                    </Link>
                    <StatusBadge status={link.status} code={link.lastStatusCode} />
                  </div>
                  <div className="mt-3 flex items-center justify-between">
                    <button onClick={() => copy(link.shortUrl)} className="font-mono text-xs text-brand">
                      /s/{link.slug}
                    </button>
                    <span className="text-xs text-muted">{link.clickCount} clicks</span>
                  </div>
                  <div className="mt-3 flex gap-2">
                    <button onClick={() => openQr(link)} className="btn-ghost btn-sm flex-1">
                      <Icon name="qr" /> QR
                    </button>
                    <button onClick={() => setEditing(link)} className="btn-ghost btn-sm flex-1">
                      <Icon name="edit" /> Edit
                    </button>
                    <button onClick={() => deleteLink(link)} className="btn-danger btn-sm">
                      <Icon name="trash" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      {/* Pagination */}
      {pagination.pages > 1 && (
        <div className="flex items-center justify-between text-sm">
          <p className="text-muted">
            Page {pagination.page} of {pagination.pages} · {pagination.total} links
          </p>
          <div className="flex gap-2">
            <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1} className="btn-ghost btn-sm">
              Previous
            </button>
            <button
              onClick={() => setPage((p) => Math.min(pagination.pages, p + 1))}
              disabled={page >= pagination.pages}
              className="btn-ghost btn-sm"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Create / edit */}
      <Modal open={creating} onClose={() => setCreating(false)} title="Create a short link" wide>
        <LinkForm collections={collections} onSubmit={createLink} onCancel={() => setCreating(false)} submitLabel="Create link" />
      </Modal>

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title="Edit link"
        description="Change the destination, the short code, or how it is organised."
        wide
      >
        {editing && (
          <LinkForm
            link={editing}
            collections={collections}
            onSubmit={(payload) => updateLink(editing.id, payload)}
            onCancel={() => setEditing(null)}
          />
        )}
      </Modal>

      {/* QR code */}
      <Modal
        open={Boolean(qrFor)}
        onClose={() => {
          setQrFor(null);
          setQrData(null);
        }}
        title="QR code"
        description={qrFor ? `/s/${qrFor.slug}` : undefined}
      >
        <div className="space-y-4 text-center">
          {qrData ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qrData} alt="QR code" className="mx-auto w-56 rounded-xl border bg-white p-2" />
              <div className="flex gap-2">
                <button onClick={() => qrFor && copy(qrFor.shortUrl)} className="btn-ghost flex-1">
                  <Icon name="copy" /> Copy link
                </button>
                <a href={qrData} download={`linkscope-${qrFor?.slug}.png`} className="btn-primary flex-1">
                  Download PNG
                </a>
              </div>
            </>
          ) : (
            <div className="skeleton mx-auto h-56 w-56" />
          )}
        </div>
      </Modal>
    </div>
  );
}
