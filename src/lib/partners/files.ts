import { NextResponse } from "next/server";

/** Sends an uploaded document as a download. Only PDFs sent from admin may be shown inline (in the viewer). */
export function fileResponse(filename: string, contentType: string, bytes: Uint8Array, inline = false) {
  return new NextResponse(bytes as unknown as BodyInit, {
    headers: {
      "Content-Type": contentType,
      "Content-Disposition": `${inline && contentType === "application/pdf" ? "inline" : "attachment"}; filename="${filename.replace(/"/g, "")}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
