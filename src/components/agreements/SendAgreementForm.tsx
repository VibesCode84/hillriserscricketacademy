"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/** Admin: upload a PDF (e.g. booking terms) and email it for the recipient to read and agree to */
export function SendAgreementForm({ customers }: { customers: { id: string; name: string; email: string; partner?: boolean }[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const to = customers.find((c) => c.id === fd.get("customerId"));
    if (!to) return setMsg({ ok: false, text: "Choose who to send it to." });
    if (!window.confirm(`Email "${fd.get("title")}" to ${to.name} (${to.email})?`)) return;
    setBusy(true);
    setMsg(null);
    const res = await fetch("/api/admin/agreements", { method: "POST", body: fd });
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok || !json.ok) return setMsg({ ok: false, text: json.message ?? "Something went wrong." });
    form.reset();
    setMsg({ ok: true, text: `Sent to ${to.name}.` });
    router.refresh();
  };
  return (
    <form onSubmit={onSubmit} className="grid gap-4 rounded-2xl border border-navy-950/10 bg-white p-5 sm:grid-cols-3">
      <div>
        <label htmlFor="ag-to" className="label">Send to</label>
        <select id="ag-to" name="customerId" defaultValue="" className="field">
          <option value="" disabled>Choose…</option>
          {customers.map((c) => <option key={c.id} value={c.id}>{c.name}{c.partner ? " (partner)" : ""}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor="ag-title" className="label">Title</label>
        <input id="ag-title" name="title" placeholder="e.g. Booking terms, January to March 2027" className="field" />
      </div>
      <div>
        <label htmlFor="ag-file" className="label">PDF</label>
        <input id="ag-file" name="file" type="file" accept="application/pdf,.pdf" className="mt-3 block w-full text-sm" />
      </div>
      <div className="flex items-center gap-4 sm:col-span-3">
        <button type="submit" disabled={busy} className="rounded-full bg-navy-950 px-5 py-2.5 text-sm font-semibold text-cream disabled:opacity-50">{busy ? "Sending…" : "Send for agreement"}</button>
        {msg && <span className={`text-sm ${msg.ok ? "text-[#1d6b3a]" : "text-[#8c1d18]"}`} role="status">{msg.text}</span>}
      </div>
    </form>
  );
}
