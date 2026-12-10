import { NextResponse } from "next/server";
import { z } from "zod";
import { parseJson } from "@/lib/http";
import { getPartnerStore } from "@/lib/partners/store";
import { notifyAgreed } from "@/lib/email";

export const dynamic = "force-dynamic";

/** The recipient agrees to a document (key from the emailed link) */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const parsed = await parseJson(req, z.object({ key: z.string().min(10).max(100), name: z.string().trim().min(2, "Please enter your name").max(100) }));
  if ("error" in parsed) return parsed.error;
  const store = getPartnerStore();
  const r = await store.agreeTo((await params).id, parsed.data.key, parsed.data.name);
  if (!r.ok) return NextResponse.json({ ok: false, message: "This link isn't valid." }, { status: 404 });
  if (r.first) {
    const found = await store.agreementByKey(r.agreement.id, r.agreement.key);
    if (found?.customer) await notifyAgreed(found.customer, r.agreement).catch((err) => console.error("[hillrisers] agreed notification failed", err));
  }
  return NextResponse.json({ ok: true, agreedAt: r.agreement.agreedAt, agreedName: r.agreement.agreedName });
}
