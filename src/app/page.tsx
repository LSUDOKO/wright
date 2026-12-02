import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto max-w-6xl px-4">
      <section className="grid gap-10 py-16 md:grid-cols-[3fr_2fr] md:py-24">
        <div>
          <h1 className="text-4xl font-semibold tracking-tight md:text-5xl">
            E-invoices built and checked against the official rules.
          </h1>
          <p className="mt-5 max-w-[55ch] text-lg leading-relaxed text-stone-600 dark:text-stone-400">
            Create EN 16931 and Peppol BIS 3.0 invoices and credit notes as UBL XML and PDF, or paste any UBL
            invoice and see which business rules it breaks, by official rule ID.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/new"
              className="rounded-md bg-emerald-800 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-900 active:translate-y-px"
            >
              Create an invoice
            </Link>
            <Link
              href="/validate"
              className="rounded-md border border-stone-300 px-4 py-2.5 text-sm font-medium hover:bg-stone-100 active:translate-y-px dark:border-stone-700 dark:hover:bg-stone-900"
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
            No accounts and no database. Drafts stay in your browser; XML you check is sent to the server for
            validation and not stored.
          </dd>
        </dl>
      </section>
    </main>
  );
}
