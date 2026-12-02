import type { Metadata } from "next";
import { ValidateForm } from "./validate-form";

export const metadata: Metadata = { title: "Check an invoice | Invoicewright" };

export default function ValidatePage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-14">
      <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">
        <span className="mark">Check</span> an invoice
      </h1>
      <p className="mt-3 max-w-[65ch] text-stone-600 dark:text-stone-400">
        Paste or upload a UBL 2.1 Invoice or CreditNote. It is checked against the official EN 16931 and
        Peppol BIS 3.0 business rules. Nothing is stored.
      </p>
      <ValidateForm />
    </main>
  );
}
