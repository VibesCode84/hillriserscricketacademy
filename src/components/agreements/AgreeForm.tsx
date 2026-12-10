"use client";

import { useState } from "react";
import { buttonClass } from "../Button";

/** "I agree": the recipient types their name and confirms */
export function AgreeForm({ id, agreementKey, title, agreed }: { id: string; agreementKey: string; title: string; agreed?: { name?: string; at: string } }) {
  const [name, setName] = useState("");
  const [tick, setTick] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(agreed);

  if (done) {
    const at = new Date(done.at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/London" });
    return <p className="rounded-2xl bg-[#e3f3e8] p-5 text-[#1d4f2f]" role="status"><strong>Agreed{done.name ? ` by ${done.name}` : ""} on {at}.</strong> Thank you.</p>;
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tick) return setError("Please tick the box to confirm.");
    setBusy(true);
    setError("");
    const res = await fetch(`/api/agreements/${id}/agree`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key: agreementKey, name }) });
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok || !json.ok) return setError(json.errors?.name ?? json.message ?? "Something went wrong. Please try again.");
    setDone({ name: json.agreedName, at: json.agreedAt });
  };

  return (
    <form onSubmit={submit} className="space-y-4 rounded-2xl bg-white p-5">
      <div>
        <label htmlFor="agree-name" className="label">Your name</label>
        <input id="agree-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" className="field" />
      </div>
      <label className="flex cursor-pointer items-start gap-3">
        <input type="checkbox" checked={tick} onChange={(e) => setTick(e.target.checked)} className="mt-1 h-5 w-5 shrink-0" />
        <span>I have read and agree to the {title.charAt(0).toLowerCase()}{title.slice(1)}.</span>
      </label>
      {error && <p className="error-text" role="alert">{error}</p>}
      <button type="submit" disabled={busy || name.trim().length < 2} className={buttonClass("dark")}>{busy ? "Saving…" : "I agree"}</button>
    </form>
  );
}
