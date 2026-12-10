import type { Metadata, Viewport } from "next";
import { Crest, Wordmark } from "@/components/Logo";
import { company } from "@/data/invoicing";
import { site } from "@/data/site";
import { cormorant, manrope } from "../fonts";
import "../globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: "HillRisers", template: "%s | HillRisers" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#071b3f", width: "device-width", initialScale: 1 };

/** Root layout for documents sent by private link (invoices, documents to agree): no site menu */
export default function DocsLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" className={`${cormorant.variable} ${manrope.variable}`}>
      <body className="min-h-screen bg-cream text-navy-950">
        <header className="bg-navy-950 print:hidden">
          <div className="container-x flex items-center gap-3 py-5">
            <Crest className="h-9 w-auto" />
            <Wordmark className="h-[1.45rem] w-auto" />
          </div>
        </header>
        <main>{children}</main>
        <footer className="container-x py-8 text-xs text-ink-muted print:hidden">
          {company.legalName} · {company.email}
        </footer>
      </body>
    </html>
  );
}
