import { notFound } from "next/navigation";
import { getPartnerStore } from "@/lib/partners/store";
import { AgreeForm } from "@/components/agreements/AgreeForm";
import { buttonClass } from "@/components/Button";

export const dynamic = "force-dynamic";
export const metadata = { title: "Please read and confirm", robots: { index: false, follow: false } };

/** A document sent from admin: read it, download it, and agree to it (needs the key from the emailed link) */
export default async function AgreementPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ key?: string }> }) {
  const [{ id }, { key }] = await Promise.all([params, searchParams]);
  const store = getPartnerStore();
  const found = await store.agreementByKey(id, key);
  if (!found || !key) notFound();
  const { agreement: a, customer } = found;
  await store.markAgreementViewed(a.id);
  const file = `/api/agreements/${a.id}/file?key=${encodeURIComponent(key)}`;
  return (
    <div className="container-x max-w-4xl py-12">
      <p className="text-sm text-ink-muted">{customer?.name}</p>
      <h1 className="mt-1 text-4xl">{a.title}</h1>
      <p className="mt-3 text-ink-muted">Please read it, then confirm below.</p>
      <div className="mt-4 flex flex-wrap gap-3">
        <a href={file} target="_blank" rel="noreferrer" className={buttonClass("dark")}>Open the PDF</a>
        <a href={`${file}&download=1`} className="rounded-full border border-navy-950/20 bg-white px-5 py-2.5 text-sm font-semibold">Download</a>
      </div>
      <object data={file} type="application/pdf" className="mt-6 hidden h-[75vh] w-full rounded-2xl border border-navy-950/10 bg-white md:block" aria-label={a.title}>
        <p className="p-6">Your browser can&rsquo;t show the PDF here. <a href={`${file}&download=1`} className="underline">Download it</a> instead.</p>
      </object>
      <div className="mt-8 max-w-xl">
        <AgreeForm id={a.id} agreementKey={key} title={a.title} agreed={a.agreedAt ? { name: a.agreedName, at: a.agreedAt } : undefined} />
      </div>
    </div>
  );
}
