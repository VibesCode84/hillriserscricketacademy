"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { BOWLING_MACHINE_PENCE, PARTNER_RATE_PENCE, sessionAbilities, sessionAgeGroups, sessionGenders, shortDate, timeLabel, type PartnerBlock, type PartnerDay } from "@/data/partners";
import { formatPrice } from "@/data/site";

type PartnerOption = { id: string; name: string };

/**
 * Admin: book a net for any weeks of a block — one session, a few weeks or the whole block — for an
 * existing partner or a new one. Saved as a booking request; tick "send invoice" to approve it at once.
 */
export function AdminBookingForm({ blocks, partners, defaults }: { blocks: PartnerBlock[]; partners: PartnerOption[]; defaults?: { blockId?: string; day?: PartnerDay; date?: string } }) {
  const router = useRouter();
  const [blockId, setBlockId] = useState(defaults?.blockId ?? blocks[0]?.id ?? "");
  const block = blocks.find((b) => b.id === blockId);
  const days = useMemo(() => [...new Set(block?.slots.map((s) => s.day) ?? [])], [block]);
  const [day, setDay] = useState<PartnerDay>(defaults?.day && days.includes(defaults.day) ? defaults.day : days[0]);
  const slots = block?.slots.filter((s) => s.day === day) ?? [];
  const allDates = slots[0]?.dates ?? [];
  const [starts, setStarts] = useState<string[]>([]);
  const [nets, setNets] = useState<number[]>([1]);
  const [dates, setDates] = useState<string[]>(defaults?.date ? [defaults.date] : []);
  const [partnerId, setPartnerId] = useState("");
  const [np, setNp] = useState({ contactName: "", orgName: "", email: "", phone: "" });
  const [machine, setMachine] = useState(false);
  const [coach, setCoach] = useState("");
  const [who, setWho] = useState({ ageGroup: "", ability: "", gender: "" });
  const [terms, setTerms] = useState<"termly" | "monthly">("termly");
  const [sendInvoice, setSendInvoice] = useState(true);
  const [separately, setSeparately] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const reset = (b: string, d?: PartnerDay) => {
    setStarts([]);
    setDates([]);
    if (b !== blockId) setBlockId(b);
    if (d) setDay(d);
  };
  const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v].sort());
  const total = starts.length * dates.length * nets.length * PARTNER_RATE_PENCE + (machine ? starts.length * dates.length * BOWLING_MACHINE_PENCE * nets.length : 0);
  const invoiceNow = sendInvoice && !separately;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    const ask = separately ? "Book these nets? No invoice is sent from here." : invoiceNow ? `Book and email an invoice for ${formatPrice(total)}?` : "Save this as a booking request?";
    if (!window.confirm(ask)) return;
    setBusy(true);
    const res = await fetch("/api/admin/partners/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        partnerId: partnerId && partnerId !== "new" ? partnerId : undefined,
        newPartner: partnerId === "new" ? { ...np, orgName: np.orgName || undefined, phone: np.phone || undefined } : undefined,
        blockId,
        day,
        starts,
        nets,
        dates,
        bowlingMachine: machine,
        machineCoach: coach || undefined,
        ageGroup: who.ageGroup || undefined,
        ability: who.ability || undefined,
        gender: who.gender || undefined,
        terms,
        sendInvoice: invoiceNow,
        invoicedSeparately: separately,
      }),
    });
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok || !json.ok) {
      const first = json.errors ? Object.values(json.errors)[0] : undefined;
      return setMsg({ ok: false, text: (first as string) ?? json.message ?? "Something went wrong." });
    }
    setMsg({ ok: true, text: separately ? "Booked — invoice it from the Invoices page." : invoiceNow ? "Booked — the invoice has been emailed." : "Saved as a booking request." });
    setStarts([]);
    setDates([]);
    router.refresh();
  };

  const chip = (on: boolean) => `rounded-full border px-3 py-1.5 text-sm ${on ? "border-navy-950 bg-navy-950 text-cream" : "border-navy-950/20 bg-white"}`;

  return (
    <form onSubmit={submit} className="space-y-5 rounded-2xl border border-navy-950/10 bg-white p-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="ab-partner" className="label">Partner</label>
          <select id="ab-partner" value={partnerId} onChange={(e) => setPartnerId(e.target.value)} className="field">
            <option value="">Choose…</option>
            {partners.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            <option value="new">+ New partner</option>
          </select>
        </div>
        <div>
          <label htmlFor="ab-block" className="label">Block</label>
          <select id="ab-block" value={blockId} onChange={(e) => reset(e.target.value, [...new Set(blocks.find((b) => b.id === e.target.value)?.slots.map((s) => s.day))][0])} className="field">
            {blocks.map((b) => <option key={b.id} value={b.id}>{b.label}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="ab-day" className="label">Day and nets</label>
          <div className="mt-1 flex gap-2">
            <select id="ab-day" value={day} onChange={(e) => reset(blockId, e.target.value as PartnerDay)} className="field !mt-0">
              {days.map((d) => <option key={d}>{d}</option>)}
            </select>
            <span className="flex gap-1" role="group" aria-label="Nets">
              {[1, 2, 3].map((n) => (
                <button key={n} type="button" aria-pressed={nets.includes(n)} onClick={() => setNets(nets.includes(n) ? nets.filter((x) => x !== n) : [...nets, n].sort())} className={chip(nets.includes(n))}>
                  Net {n}
                </button>
              ))}
            </span>
          </div>
        </div>
      </div>

      {partnerId === "new" && (
        <div className="grid gap-3 rounded-xl bg-cream-200 p-4 sm:grid-cols-4">
          {(["contactName", "orgName", "email", "phone"] as const).map((k) => (
            <input key={k} aria-label={k} value={np[k]} onChange={(e) => setNp({ ...np, [k]: e.target.value })} placeholder={{ contactName: "Name", orgName: "Organisation (optional)", email: "Email", phone: "Phone (optional)" }[k]} className="field !mt-0" />
          ))}
        </div>
      )}

      <fieldset>
        <legend className="label">Times</legend>
        <div className="flex flex-wrap gap-2">
          {slots.map((s) => (
            <button key={s.start} type="button" onClick={() => setStarts(toggle(starts, s.start))} className={chip(starts.includes(s.start))}>
              {timeLabel(s.start)}–{timeLabel(s.end)}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="label">
          Weeks{" "}
          <button type="button" onClick={() => setDates(dates.length === allDates.length ? [] : allDates)} className="ml-2 text-xs font-semibold underline">
            {dates.length === allDates.length ? "Clear" : "Whole block"}
          </button>
        </legend>
        <div className="flex flex-wrap gap-2">
          {allDates.map((d) => (
            <button key={d} type="button" onClick={() => setDates(toggle(dates, d))} className={chip(dates.includes(d))}>{shortDate(d)}</button>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-3 sm:grid-cols-3">
        {(
          [
            ["ageGroup", "Age group", sessionAgeGroups],
            ["ability", "Ability", sessionAbilities],
            ["gender", "Gender", sessionGenders],
          ] as const
        ).map(([k, label, options]) => (
          <select key={k} aria-label={label} value={who[k]} onChange={(e) => setWho({ ...who, [k]: e.target.value })} className="field !mt-0">
            <option value="">{label} (optional)</option>
            {options.map((o) => <option key={o}>{o}</option>)}
          </select>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm">
        <label className="flex items-center gap-2"><input type="checkbox" checked={machine} onChange={(e) => setMachine(e.target.checked)} className="h-4 w-4" /> Bowling machine</label>
        {machine && <input value={coach} onChange={(e) => setCoach(e.target.value)} placeholder="Level 2 coach operating it" className="field !mt-0 max-w-xs" />}
        <label className="flex items-center gap-2"><input type="radio" checked={terms === "termly"} onChange={() => setTerms("termly")} /> One invoice</label>
        <label className="flex items-center gap-2"><input type="radio" checked={terms === "monthly"} onChange={() => setTerms("monthly")} /> Monthly</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={invoiceNow} disabled={separately} onChange={(e) => setSendInvoice(e.target.checked)} className="h-4 w-4" /> Send the invoice now</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={separately} onChange={(e) => setSeparately(e.target.checked)} className="h-4 w-4" /> Invoiced separately (Invoices page)</label>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={busy || !starts.length || !dates.length || !nets.length || !partnerId} className="rounded-full bg-navy-950 px-5 py-2.5 text-sm font-semibold text-cream disabled:opacity-50">
          {busy ? "Saving…" : separately ? "Book nets" : invoiceNow ? `Book and send invoice${total ? ` (${formatPrice(total)})` : ""}` : "Save booking request"}
        </button>
        <span className="text-sm text-ink-muted">{nets.length} net{nets.length === 1 ? "" : "s"} × {starts.length} hour{starts.length === 1 ? "" : "s"} × {dates.length} week{dates.length === 1 ? "" : "s"}</span>
        {msg && <span className={`text-sm ${msg.ok ? "text-[#1d6b3a]" : "text-[#8c1d18]"}`} role="status">{msg.text}</span>}
      </div>
    </form>
  );
}
