import { NextResponse } from "next/server";
import { getPartnerStore } from "@/lib/partners/store";
import { fileResponse } from "@/lib/partners/files";

export const dynamic = "force-dynamic";

/** The PDF of a document sent for agreement: needs the secret key from the emailed link */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const url = new URL(req.url);
  const store = getPartnerStore();
  const found = await store.agreementByKey((await params).id, url.searchParams.get("key") ?? undefined);
  const bytes = found && (await store.agreementFile(found.agreement.id));
  if (!found || !bytes) return new NextResponse("Not found", { status: 404 });
  return fileResponse(found.agreement.filename, "application/pdf", bytes, url.searchParams.get("download") !== "1");
}
