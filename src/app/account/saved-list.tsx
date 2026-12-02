"use client";

import { useCallback, useEffect, useState } from "react";
import { Show, SignInButton, useAuth } from "@clerk/nextjs";
import { call, type SavedInvoice } from "@/accounts/api";
import { exponent } from "@/money/currency";
import { format } from "@/money/decimal";

const btn =
  "rounded-md border border-stone-300 px-3 py-1.5 text-sm hover:bg-stone-100 dark:border-stone-700 dark:hover:bg-stone-900";

function amount(inv: SavedInvoice): string {
  try {
    return `${format({ units: BigInt(inv.payableMinor), scale: exponent(inv.currency) })} ${inv.currency}`;
  } catch {
    return `${inv.payableMinor} (minor units) ${inv.currency}`;
  }
}

export function SavedList() {
  return (
    <div className="mt-8">
      <Show when="signed-out">
        <SignInButton mode="modal">
          <button type="button" className={btn}>
            Sign in to see your saved invoices
          </button>
        </SignInButton>
      </Show>
      <Show when="signed-in">
        <List />
      </Show>
    </div>
  );
}

function List() {
  const { getToken } = useAuth();
  const [items, setItems] = useState<SavedInvoice[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmAll, setConfirmAll] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await call<{ invoices: SavedInvoice[] }>(await getToken(), "/v1/invoices");
      setItems(r.invoices);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load.");
    }
  }, [getToken]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial fetch from an external API
    void load();
  }, [load]);

  async function act(fn: () => Promise<unknown>) {
    try {
      await fn();
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Request failed.");
    }
  }

  async function downloadXml(inv: SavedInvoice) {
    const full = await call<SavedInvoice>(await getToken(), `/v1/invoices/${inv.id}`);
    const url = URL.createObjectURL(new Blob([full.xml ?? ""], { type: "application/xml" }));
    const a = Object.assign(document.createElement("a"), {
      href: url,
      download: `${inv.kind === "Invoice" ? "invoice" : "credit-note"}-${inv.number.replace(/[^\w.-]+/g, "_")}.xml`,
    });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  if (error)
    return (
      <p role="alert" className="text-sm text-red-700 dark:text-red-400">
        {error}
      </p>
    );
  if (!items)
    return <div className="h-24 animate-pulse rounded-md bg-stone-100 dark:bg-stone-900" aria-busy="true" />;
  if (!items.length)
    return (
      <p className="text-sm text-stone-600 dark:text-stone-400">
        Nothing saved yet. Use “Save to my account” in the editor.
      </p>
    );

  return (
    <div className="grid gap-6">
      <ul className="divide-y divide-stone-200 border-y border-stone-200 dark:divide-stone-800 dark:border-stone-800">
        {items.map((inv) => (
          <li key={inv.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div>
              <p className="font-medium">
                {inv.kind === "Invoice" ? "Invoice" : "Credit note"} {inv.number}
              </p>
              <p className="text-sm text-stone-600 dark:text-stone-400">
                {amount(inv)} · saved {new Date(inv.createdAt).toLocaleString()} ·{" "}
                {inv.verdict && inv.verdict.xmlSha256 === inv.xmlSha256
                  ? inv.verdict.valid
                    ? "passed the official rules"
                    : `failed ${inv.verdict.errors ?? 0} official rule(s)`
                  : "not checked"}{" "}
                (not legal or tax advice)
              </p>
            </div>
            <div className="flex gap-2">
              <button type="button" className={btn} onClick={() => act(() => downloadXml(inv))}>
                Download XML
              </button>
              <button
                type="button"
                className={btn}
                onClick={async () =>
                  act(async () => call(await getToken(), `/v1/invoices/${inv.id}`, { method: "DELETE" }))
                }
              >
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>
      <div className="flex items-center gap-3 text-sm">
        {confirmAll ? (
          <>
            <span>Delete all {items.length} saved invoices? This cannot be undone.</span>
            <button
              type="button"
              className={`${btn} border-red-600 text-red-700 dark:text-red-400`}
              onClick={async () => {
                setConfirmAll(false);
                await act(async () => call(await getToken(), "/v1/me/data", { method: "DELETE" }));
              }}
            >
              Yes, delete all
            </button>
            <button type="button" className={btn} onClick={() => setConfirmAll(false)}>
              Cancel
            </button>
          </>
        ) : (
          <button type="button" className={btn} onClick={() => setConfirmAll(true)}>
            Delete all my data
          </button>
        )}
      </div>
    </div>
  );
}
