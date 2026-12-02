"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Show, SignInButton, useAuth } from "@clerk/nextjs";
import type { Dec } from "@/money/decimal";
import type { ValidationResult } from "@/validate/types";
import { call, sha256Hex, type NewInvoice } from "./api";

type Props = {
  number: string;
  kind: "Invoice" | "CreditNote";
  currency: string;
  /** PayableAmount from src/tax, already rounded to the currency's minor unit. */
  payable: Dec;
  xml: string;
  /** The official verdict, only when it was made for this exact xml (rule 6). */
  verdict: ValidationResult | null;
  className: string;
};

type State =
  { kind: "idle" } | { kind: "saving"; xml: string } | { kind: "saved" | "error"; xml: string; text: string };

export function SaveButton(p: Props) {
  const { getToken } = useAuth();
  const [state, setState] = useState<State>({ kind: "idle" });
  const latest = useRef(0);
  // A status belongs to the XML it was about: an edit hides it.
  const shown = state.kind !== "idle" && state.xml === p.xml ? state : null;

  async function save() {
    const xml = p.xml;
    const run = ++latest.current;
    // Only the most recent save may report; an older response is dropped (rule 6).
    const finish = (s: State) => {
      if (run === latest.current) setState(s);
    };
    setState({ kind: "saving", xml });
    try {
      // Rule 1: integer minor units. payable is rounded to the currency exponent by src/tax.
      const minor = Number(p.payable.units);
      if (!Number.isSafeInteger(minor)) throw new Error("Amount too large to save.");
      const v = p.verdict?.ok ? p.verdict : null;
      const body: NewInvoice = {
        number: p.number,
        kind: p.kind,
        currency: p.currency,
        payableMinor: minor,
        xml,
        verdict: v && {
          xmlSha256: await sha256Hex(xml),
          valid: v.valid,
          failures: v.failures.map((f) => ({
            id: f.id,
            severity: f.severity,
            text: f.message,
            location: f.location,
          })),
        },
      };
      await call(await getToken(), "/v1/invoices", { method: "POST", body: JSON.stringify(body) });
      finish({ kind: "saved", xml, text: "Saved to your account." });
    } catch (e) {
      finish({ kind: "error", xml, text: e instanceof Error ? e.message : "Saving failed." });
    }
  }

  return (
    <div className="grid gap-1">
      <Show when="signed-in">
        <button type="button" className={p.className} disabled={shown?.kind === "saving"} onClick={save}>
          {shown?.kind === "saving" ? "Saving…" : "Save to my account"}
        </button>
      </Show>
      <Show when="signed-out">
        <SignInButton mode="modal">
          <button type="button" className={p.className}>
            Sign in to save
          </button>
        </SignInButton>
      </Show>
      {shown && shown.kind !== "saving" && (
        <p role="status" className="text-sm text-stone-600 dark:text-stone-400">
          {shown.text}{" "}
          {shown.kind === "saved" && (
            <Link href="/account" className="underline">
              View saved
            </Link>
          )}
        </p>
      )}
    </div>
  );
}
