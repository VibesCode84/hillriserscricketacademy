import Link from "next/link";
import { getBlock, itemDates, londonDate, machineKey, releasedBlocks, requiredDocumentKinds, slotKey, timeLabel, type PartnerDay } from "@/data/partners";
import { getPartnerStore, holds, type NetBooking } from "@/lib/partners/store";
import { AdminBookingForm } from "@/components/admin/AdminBookingForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Calendar" };

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const addDays = (iso: string, n: number) => {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const weekday = (iso: string) => WEEKDAYS[new Date(`${iso}T12:00:00Z`).getUTCDay()];
/** The Monday of the week containing a date */
const monday = (iso: string) => addDays(iso, -((new Date(`${iso}T12:00:00Z`).getUTCDay() + 6) % 7));
const long = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

type Cell = { text: string; tone: "amber" | "red" };
const tone = { amber: "bg-[#fdf0d5] text-[#8a5a00]", red: "bg-[#fbeae8] text-[#8c1d18]" };

export default async function CalendarPage({ searchParams }: { searchParams: Promise<{ week?: string }> }) {
  const sp = await searchParams;
  const start = monday(/^\d{4}-\d{2}-\d{2}$/.test(sp.week ?? "") ? sp.week! : londonDate(new Date()));
  const week = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const store = getPartnerStore();
  const [bookings, partners, documents] = await Promise.all([store.bookingsFor(), store.listPartners(), store.documentsFor()]);
  const docsIn = (pid: string) => requiredDocumentKinds.every((k) => documents.some((d) => d.partnerId === pid && d.kind === k && d.review !== "rejected"));
  const name = (pid: string) => partners.find((p) => p.id === pid)?.orgName ?? "?";

  // Who has each net (and the machine) on each date
  const taken = new Map<string, Cell>();
  for (const b of bookings) {
    if (!holds(b) || getBlock(b.blockId)?.test) continue;
    const cell = describe(b, docsIn(b.partnerId), name(b.partnerId));
    for (const i of b.items) {
      for (const d of itemDates(b.blockId, i)) {
        taken.set(`${d}|${i.slotKey}`, cell);
        if (i.bowlingMachine) taken.set(`${d}|${machineKey(b.blockId, i)}`, { ...cell, text: name(b.partnerId) });
      }
    }
  }

  const days = week
    .map((date) => {
      const sessions = releasedBlocks.flatMap((block) => block.slots.filter((s) => s.dates.includes(date)).map((s) => ({ block, s })));
      return { date, sessions };
    })
    .filter((d) => d.sessions.length);
  const free = days.reduce((n, d) => n + d.sessions.reduce((m, { block, s }) => m + s.nets.filter((net) => !taken.has(`${d.date}|${slotKey(block.id, s, net)}`)).length, 0), 0);
  const first = days[0];

  return (
    <div className="mx-auto max-w-7xl px-5 py-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl">Net calendar</h1>
          <p className="text-sm text-ink-muted">Week of {long(start)} · {free} net-hours free</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm font-semibold">
          <Link href={`/admin/calendar?week=${addDays(start, -7)}`} className="rounded-full border border-navy-950/20 bg-white px-4 py-2">← Previous</Link>
          <Link href="/admin/calendar" className="rounded-full border border-navy-950/20 bg-white px-4 py-2">This week</Link>
          <Link href={`/admin/calendar?week=${addDays(start, 7)}`} className="rounded-full border border-navy-950/20 bg-white px-4 py-2">Next →</Link>
          <form action="/admin/calendar" className="flex items-center gap-2">
            <input type="date" name="week" defaultValue={start} aria-label="Go to week" className="rounded-lg border border-navy-950/20 px-2 py-1.5 font-normal" />
            <button className="rounded-full bg-navy-950 px-4 py-2 text-cream">Go</button>
          </form>
        </div>
      </header>

      <p className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-muted">
        <span><span className="mr-1.5 inline-block h-3 w-3 rounded bg-[#e3f3e8] align-middle" />Free</span>
        <span><span className="mr-1.5 inline-block h-3 w-3 rounded bg-[#fdf0d5] align-middle" />Requested, invoiced, or paid with documents missing</span>
        <span><span className="mr-1.5 inline-block h-3 w-3 rounded bg-[#fbeae8] align-middle" />Booked (paid, documents in)</span>
      </p>

      {days.length === 0 ? (
        <p className="mt-8 rounded-2xl bg-white p-6 text-ink-muted">No sessions this week.</p>
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          {days.map(({ date, sessions }) => (
            <section key={date} className="overflow-hidden rounded-2xl border border-navy-950/10 bg-white">
              <h2 className="border-b border-navy-950/10 px-4 py-3 text-xl">{long(date)} <span className="text-sm text-ink-muted">· {sessions[0].block.label}</span></h2>
              <table className="w-full text-left text-sm">
                <thead className="text-xs uppercase tracking-wider text-ink-muted">
                  <tr><th className="px-3 py-2">Time</th>{[1, 2, 3].map((n) => <th key={n} className="px-3 py-2">Net {n}</th>)}<th className="px-3 py-2">Machine</th></tr>
                </thead>
                <tbody className="divide-y divide-navy-950/5">
                  {sessions.map(({ block, s }) => (
                    <tr key={`${block.id}${s.start}`}>
                      <td className="whitespace-nowrap px-3 py-2 font-semibold">{timeLabel(s.start)}</td>
                      {[1, 2, 3].map((n) => {
                        if (!s.nets.includes(n)) return <td key={n} className="px-3 py-2 text-ink-muted/40">—</td>;
                        const c = taken.get(`${date}|${slotKey(block.id, s, n)}`);
                        return <td key={n} className={`px-3 py-2 text-xs font-semibold ${c ? tone[c.tone] : "bg-[#e3f3e8] text-[#1d6b3a]"}`}>{c?.text ?? "Free"}</td>;
                      })}
                      <td className="px-3 py-2 text-xs">{taken.get(`${date}|${machineKey(block.id, s)}`)?.text ?? <span className="text-[#1d6b3a]">Free</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          ))}
        </div>
      )}

      <section className="mt-12">
        <h2 className="text-2xl">Add a booking</h2>
        <p className="mt-1 text-sm text-ink-muted">Any weeks of a block, down to a single session. Only here — partners book whole blocks online.</p>
        <div className="mt-4">
          <AdminBookingForm
            key={start}
            blocks={releasedBlocks}
            partners={partners.map((p) => ({ id: p.id, name: p.orgName }))}
            defaults={first ? { blockId: first.sessions[0].block.id, day: weekday(first.date) as PartnerDay, date: first.date } : undefined}
          />
        </div>
      </section>
    </div>
  );
}

function describe(b: NetBooking, docs: boolean, who: string): Cell {
  if (b.status === "confirmed") return docs ? { text: who, tone: "red" } : { text: `${who} · docs missing`, tone: "amber" };
  if (b.status === "pending_payment") return { text: `${who} · invoice due`, tone: "amber" };
  if (b.status === "reserved") return { text: `${who} · deposit`, tone: "amber" };
  return { text: `${who} · request`, tone: "amber" };
}

