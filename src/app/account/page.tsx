import type { Metadata } from "next";
import { accountsEnabled } from "@/accounts/config";
import { SavedList } from "./saved-list";

export const metadata: Metadata = { title: "Saved invoices | Invoicewright" };

export default function AccountPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-14">
      <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">
        <span className="mark">Saved</span> invoices
      </h1>
      <p className="mt-3 max-w-[65ch] text-stone-600 dark:text-stone-400">
        Invoices you saved while signed in. They are stored in your account so you can download them again.
        You can delete one, or everything, at any time.
      </p>
      {accountsEnabled ? (
        <SavedList />
      ) : (
        <p className="mt-8 text-sm text-stone-600 dark:text-stone-400">
          Accounts are not enabled on this deployment. Invoices stay in your browser only.
        </p>
      )}
    </main>
  );
}
