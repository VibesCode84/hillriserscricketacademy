import { NextResponse } from "next/server";
import { slotKey } from "@/data/partners";
import { parseJson } from "@/lib/http";
import { adminBookingSchema } from "@/lib/validation";
import { getPartnerStore } from "@/lib/partners/store";
import { approveRequest } from "@/lib/partners/notify";

export const dynamic = "force-dynamic";

/**
 * Admin (behind the admin password, see middleware): a booking for chosen weeks of a block — down to a
 * single session — for an existing partner or a new one. Not offered on the public site, which takes
 * block bookings only. Optionally approves it straight away, which emails the invoice.
 */
export async function POST(req: Request) {
  const parsed = await parseJson(req, adminBookingSchema);
  if ("error" in parsed) return parsed.error;
  const v = parsed.data;
  const store = getPartnerStore();
  let partnerId = v.partnerId;
  if (!partnerId && v.newPartner) {
    const existing = await store.partnerByEmail(v.newPartner.email);
    partnerId = existing?.id ?? (await store.createPartner({ ...v.newPartner, orgName: v.newPartner.orgName || v.newPartner.contactName, phone: v.newPartner.phone ?? "", type: "Other" })).partner.id;
  }
  const r = await store.reserve({
    partnerId: partnerId!,
    blockId: v.blockId,
    items: v.starts.flatMap((start) => v.nets.map((net) => ({
      slotKey: slotKey(v.blockId, { day: v.day, start }, net),
      bowlingMachine: v.bowlingMachine,
      ageGroup: v.ageGroup,
      ability: v.ability,
      gender: v.gender,
      dates: v.dates,
    }))),
    machineCoach: v.machineCoach,
    terms: v.terms,
  });
  if (!r.ok) return NextResponse.json({ ok: false, message: r.message }, { status: r.reason === "taken" ? 409 : 400 });
  if (v.invoicedSeparately) {
    await store.bookInvoicedSeparately(r.booking.id);
  } else if (v.sendInvoice) {
    const a = await approveRequest(r.booking.id);
    if (!a.ok) return NextResponse.json({ ok: false, message: `Booking saved as a request, but the invoice wasn't sent: ${a.message}` }, { status: 409 });
  }
  return NextResponse.json({ ok: true, bookingId: r.booking.id });
}
