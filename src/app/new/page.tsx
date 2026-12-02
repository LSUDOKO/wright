import type { Metadata } from "next";
import { Editor } from "./editor";

export const metadata: Metadata = { title: "New invoice | Invoicewright" };

export default function NewInvoicePage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-14">
      <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">
        <span className="mark">New</span> invoice
      </h1>
      <p className="mt-3 max-w-[65ch] text-stone-600 dark:text-stone-400">
        Fill in the invoice. Totals and VAT update as you type. Your draft is saved in this browser only.
      </p>
      <Editor aiFill={Boolean(process.env.GROQ_API_KEY)} />
    </main>
  );
}
