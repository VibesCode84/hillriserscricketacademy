import { NextResponse } from "next/server";
import { MAX_UPLOAD_BYTES } from "@/data/partners";
import { site } from "@/data/site";
import { getPartnerStore } from "@/lib/partners/store";
import { sendAgreementEmail } from "@/lib/email";

export const dynamic = "force-dynamic";

/** Admin (behind the admin password, see middleware): upload a PDF and email it for the recipient to agree to */
export async function POST(req: Request) {
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ ok: false, message: "Invalid upload" }, { status: 400 });
  }
  const customerId = String(form.get("customerId") ?? "");
  const title = String(form.get("title") ?? "").trim().slice(0, 120);
  const file = form.get("file");
  if (!customerId) return NextResponse.json({ ok: false, message: "Choose who to send it to." }, { status: 400 });
  if (title.length < 3) return NextResponse.json({ ok: false, message: "Give the document a title." }, { status: 400 });
  if (!(file instanceof File) || file.size === 0) return NextResponse.json({ ok: false, message: "Choose a PDF." }, { status: 400 });
  if (file.type !== "application/pdf") return NextResponse.json({ ok: false, message: "Please upload a PDF." }, { status: 400 });
  if (file.size > MAX_UPLOAD_BYTES) return NextResponse.json({ ok: false, message: "Files must be 10 MB or smaller." }, { status: 400 });
  const store = getPartnerStore();
  const filename = (file.name || "document.pdf").replace(/[^\w.\- ()]/g, "_").slice(0, 120);
  const a = await store.addAgreement({ customerId, title, filename, size: file.size }, new Uint8Array(await file.arrayBuffer()));
  if (!a) return NextResponse.json({ ok: false, message: "Choose who to send it to." }, { status: 400 });
  const customer = (await store.listCustomers()).find((c) => c.id === customerId);
  if (customer) {
    try {
      await sendAgreementEmail(customer, { title, link: `${site.url}/agreement/${a.id}?key=${a.key}` });
    } catch (err) {
      console.error("[hillrisers] agreement email failed", a.id, err);
      return NextResponse.json({ ok: false, message: "Saved, but the email couldn't be sent. Copy the link and send it yourself." }, { status: 502 });
    }
  }
  return NextResponse.json({ ok: true });
}
