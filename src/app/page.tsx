import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto max-w-5xl px-4">
      <section className="grid gap-10 py-16 md:grid-cols-[3fr_2fr] md:py-24">
        <div>
          <h1 className="text-4xl font-semibold tracking-tight md:text-5xl">
            E-invoices the official validator accepts.
          </h1>
          <p className="mt-5 max-w-[55ch] text-lg leading-relaxed text-stone-600 dark:text-stone-400">
            Create EN 16931 and Peppol BIS 3.0 invoices as UBL XML and PDF, or check any UBL invoice against
            the official business rules.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/validate"
              className="rounded-md bg-emerald-800 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-900 active:translate-y-px"
            >
              Check an invoice
            </Link>
          </div>
        </div>
        <dl className="self-end border-l border-stone-300 pl-6 text-sm dark:border-stone-700">
          <dt className="font-medium">Rules</dt>
          <dd className="mb-4 text-stone-600 dark:text-stone-400">
            CEN EN 16931 and Peppol BIS Billing 3.0.21, run from the official Schematron artifacts.
          </dd>
          <dt className="font-medium">Second opinion</dt>
          <dd className="mb-4 text-stone-600 dark:text-stone-400">
            Every change is compared against the KoSIT reference validator in CI.
          </dd>
          <dt className="font-medium">Privacy</dt>
          <dd className="text-stone-600 dark:text-stone-400">
            No accounts and no database. Drafts stay in your browser.
          </dd>
        </dl>
      </section>
    </main>
  );
}
