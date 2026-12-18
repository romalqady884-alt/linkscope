"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { SerializedLink } from "@/lib/links";
import { Icon } from "./icons";
import { Modal } from "./modal";
import { LinkForm, type LinkPayload } from "./link-form";
import { useToast } from "./toast";

type Option = { id: string; name: string; color?: string };

export function LinkDetailActions({
  link,
  collections,
}: {
  link: SerializedLink;
  collections: Option[];
}) {
  const router = useRouter();
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [qr, setQr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [reason, setReason] = useState("");

  async function copy() {
    try {
      await navigator.clipboard.writeText(link.shortUrl);
      toast.push("Short link copied", "success");
    } catch {
      toast.push("Could not copy the link", "error");
    }
  }

  async function checkNow() {
    setBusy(true);
    try {
      const response = await fetch(`/api/links/${link.id}/check`, { method: "POST" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Check failed");
      toast.push(data.result.statusCode ? `HTTP ${data.result.statusCode}` : `Failed: ${data.result.error}`, data.result.ok ? "success" : "error");
      router.refresh();
    } catch (error) {
      toast.push(error instanceof Error ? error.message : "Check failed", "error");
    } finally {
      setBusy(false);
    }
  }

  async function save(payload: LinkPayload) {
    const response = await fetch(`/api/links/${link.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error ?? "Could not save");
    toast.push("Link updated", "success");
    setEditing(false);
    router.refresh();
  }

  async function remove() {
    if (!window.confirm("Delete this link and its click history?")) return;
    const response = await fetch(`/api/links/${link.id}`, { method: "DELETE" });
    if (!response.ok) {
      toast.push("Could not delete the link", "error");
      return;
    }
    toast.push("Link deleted", "info");
    router.push("/dashboard/links");
    router.refresh();
  }

  async function showQr() {
    const response = await fetch(`/api/links/${link.id}/qr`);
    const data = await response.json();
    if (response.ok) setQr(data.dataUrl);
  }

  async function sendReport() {
    const response = await fetch("/api/reports", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ linkId: link.id, reason }),
    });
    const data = await response.json();
    if (!response.ok) {
      toast.push(data.error ?? "Could not send the report", "error");
      return;
    }
    toast.push("Report sent to the admins", "success");
    setReporting(false);
    setReason("");
  }

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <button onClick={copy} className="btn-primary">
          <Icon name="copy" /> Copy short link
        </button>
        <a href={`/s/${link.slug}`} target="_blank" rel="noreferrer" className="btn-ghost">
          <Icon name="external" /> Open
        </a>
        <button onClick={checkNow} disabled={busy} className="btn-ghost">
          <Icon name="refresh" className={busy ? "animate-spin" : ""} /> {busy ? "Checking…" : "Check now"}
        </button>
        <button onClick={showQr} className="btn-ghost">
          <Icon name="qr" /> QR
        </button>
        <button onClick={() => setEditing(true)} className="btn-ghost">
          <Icon name="edit" /> Edit
        </button>
        <button onClick={() => setReporting(true)} className="btn-ghost">
          <Icon name="flag" /> Report
        </button>
        <button onClick={remove} className="btn-danger">
          <Icon name="trash" /> Delete
        </button>
      </div>

      <Modal open={editing} onClose={() => setEditing(false)} title="Edit link" wide>
        <LinkForm link={link} collections={collections} onSubmit={save} onCancel={() => setEditing(false)} />
      </Modal>

      <Modal open={Boolean(qr)} onClose={() => setQr(null)} title="QR code" description={`/s/${link.slug}`}>
        <div className="space-y-4 text-center">
          {qr ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qr} alt="QR code" className="mx-auto w-56 rounded-xl border bg-white p-2" />
              <a href={qr} download={`linkscope-${link.slug}.png`} className="btn-primary w-full">
                Download PNG
              </a>
            </>
          ) : (
            <div className="skeleton mx-auto h-56 w-56" />
          )}
        </div>
      </Modal>

      <Modal
        open={reporting}
        onClose={() => setReporting(false)}
        title="Report this link"
        description="Admins review reports about phishing, spam or dead links."
      >
        <div className="space-y-4">
          <div>
            <label className="label" htmlFor="reason">
              What is wrong?
            </label>
            <textarea
              id="reason"
              className="input min-h-24"
              placeholder="For example: this link redirects to a fake login page"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setReporting(false)} className="btn-ghost">
              Cancel
            </button>
            <button onClick={sendReport} disabled={reason.trim().length < 5} className="btn-primary">
              Send report
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}
