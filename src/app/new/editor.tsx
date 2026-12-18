"use client";

import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import { format } from "@/money/decimal";
import { CURRENCIES } from "@/money/currency";
import { totals } from "@/tax/breakdown";
import { VAT_CATEGORIES, type VatCategory } from "@/tax/categories";
import { buildUbl } from "@/ubl/build";
import { docProblems, type Problem } from "@/ubl/check";
import type { InvoiceDoc, Line, Party } from "@/ubl/model";
import { sampleInvoice } from "@/ubl/sample";
import type { ValidationResult } from "@/validate/types";
import { accountsEnabled } from "@/accounts/config";
import { SaveButton } from "@/accounts/save-button";
import type { ReviewContext } from "@/ai/draft";
import {
  getDraftRevision,
  getServerRevision,
  getServerSnapshot,
  getSnapshot,
  parseDraft,
  saveDraft,
  subscribe,
} from "./draft-store";
import { AiFill } from "./ai-fill";

const input =
  "w-full rounded-md border border-stone-300 bg-white px-2.5 py-1.5 text-sm text-stone-900 focus:outline-2 focus:outline-cobalt aria-[invalid=true]:border-red-600 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100";
const primary = "btn-glass btn-sm";
const secondary = "btn-glass btn-light btn-sm";

const UNITS = [
  ["C62", "Piece"],
  ["HUR", "Hour"],
  ["DAY", "Day"],
  ["MON", "Month"],
  ["KGM", "Kilogram"],
] as const;

function download(name: string, data: BlobPart, type: string) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function Editor({ aiFill = false }: { aiFill?: boolean }) {
  const raw = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const doc = useMemo(() => parseDraft(raw) ?? sampleInvoice(), [raw]);
  const [check, setCheck] = useState<CheckState>({ kind: "idle" });
  const revision = useSyncExternalStore(subscribe, getDraftRevision, getServerRevision);
  const [review, setReview] = useState<ReviewContext>({ source: "", decision: "manual" });
  const [reviewRevision, setReviewRevision] = useState(0);
  const reviewCounter = useRef(0);
  const confirmationCounter = useRef(0);
  const validationCounter = useRef(0);
  const key = `${revision}:${reviewRevision}`;
  const [confirmed, setConfirmed] = useState({ key: "", commercial: false, vat: false });
  const [approval, setApproval] = useState<{ key: string; record: Record<string, unknown> } | null>(null);
  const [approving, setApproving] = useState(false);
  const [approvalError, setApprovalError] = useState("");
  const commercialConfirmed = confirmed.key === key && confirmed.commercial;
  const vatConfirmed = confirmed.key === key && confirmed.vat;
  const pending = review.decision === "pending";

  function onReview(next: ReviewContext) {
    setReview(next);
    reviewCounter.current++;
    setReviewRevision(reviewCounter.current);
    setApproval(null);
    setApprovalError("");
  }

  const problems = useMemo(() => docProblems(doc), [doc]);
  const xml = useMemo(() => (problems.length ? null : buildUbl(doc)), [doc, problems]);
  // A verdict belongs to the exact XML it checked: edits here or in another tab hide it.
  const shown: CheckState =
    check.kind !== "idle" && check.xml === xml && check.key === key ? check : { kind: "idle" };
  const passes = shown.kind === "done" && shown.result.ok && shown.result.valid;
  const canApprove = passes && commercialConfirmed && vatConfirmed && !pending;
  const canExport = canApprove && approval?.key === key;
  const lineProblems = problems.some((p) => p.field.startsWith("lines.") || p.field === "currency");
  const t = useMemo(() => (lineProblems ? null : totals(doc.lines, doc.currency)), [doc, lineProblems]);
  const err = (field: string) => problems.find((p) => p.field === field)?.message;

  const update = (patch: Partial<InvoiceDoc>) => saveDraft({ ...doc, ...patch });
  const updateParty = (who: "seller" | "buyer", patch: Partial<Party>) =>
    update({ [who]: { ...doc[who], ...patch } });
  const updateLine = (i: number, patch: Partial<Line>) =>
    update({ lines: doc.lines.map((l, j) => (j === i ? { ...l, ...patch } : l)) });

  const fileBase = `${doc.kind === "Invoice" ? "invoice" : "credit-note"}-${doc.number.replace(/[^\w.-]+/g, "_") || "draft"}`;

  async function downloadPdf() {
    if (!canExport) return;
    const confirmationRevision = confirmationCounter.current;
    const validationRevision = validationCounter.current;
    const { renderPdf } = await import("@/pdf/render");
    const pdf = await renderPdf(doc);
    if (
      getDraftRevision() === revision &&
      reviewCounter.current === reviewRevision &&
      confirmationCounter.current === confirmationRevision &&
      validationCounter.current === validationRevision
    )
      download(`${fileBase}.pdf`, pdf as BlobPart, "application/pdf");
  }

  async function runCheck() {
    if (!xml || pending) return;
    validationCounter.current++;
    setApproval(null);
    setCheck({ kind: "loading", xml, key });
    let next: CheckState;
    try {
      const res = await fetch("/api/validate", {
        method: "POST",
        headers: { "content-type": "application/xml" },
        body: xml,
      });
      const body = (await res.json().catch(() => null)) as ValidationResult | null;
      if (!body) throw new Error(`The server answered ${res.status}.`);
      next = { kind: "done", result: body, xml, key };
    } catch (e) {
      next = { kind: "error", message: e instanceof Error ? e.message : "Request failed.", xml, key };
    }
    // Only the latest request may set the verdict.
    setCheck((cur) => (cur.kind === "loading" && cur.xml === xml && cur.key === key ? next : cur));
  }

  async function approve() {
    if (!canApprove || !xml || shown.kind !== "done") return;
    const confirmationRevision = confirmationCounter.current;
    const validationRevision = validationCounter.current;
    setApproving(true);
    setApprovalError("");
    const hash = async (value: string) =>
      Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value))))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
    try {
      const [xmlHash, draftHash, sourceHash] = await Promise.all([
        hash(xml),
        hash(JSON.stringify(doc)),
        hash(review.source),
      ]);
      if (
        getDraftRevision() !== revision ||
        reviewCounter.current !== reviewRevision ||
        confirmationCounter.current !== confirmationRevision ||
        validationCounter.current !== validationRevision
      )
        return;
      setApproval({
        key,
        record: {
          version: 1,
          approvedAt: new Date().toISOString(),
          xmlSha256: xmlHash,
          draftSha256: draftHash,
          sourceSha256: sourceHash,
          draft: doc,
          review,
          validation: shown.result,
          humanConfirmed: { commercialFields: true, vatTreatment: true },
          notice:
            "Local review evidence, not a tamper-proof audit or legal/tax certification. Contains the source and invoice; keep private.",
        },
      });
    } catch {
      setApprovalError("Could not create review evidence. Use HTTPS or localhost and try again.");
    } finally {
      setApproving(false);
    }
  }

  return (
    <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_22rem]">
      <div className="grid gap-10">
        <AiFill liveEnabled={aiFill} onReview={onReview} />
        <Section title="Document">
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Type">
              <select
                className={input}
                value={doc.kind}
                onChange={(e) => {
                  const kind = e.target.value as InvoiceDoc["kind"];
                  // The credited-invoice field only shows on credit notes; never keep a hidden value.
                  update(kind === "Invoice" ? { kind, precedingInvoice: undefined } : { kind });
                }}
              >
                <option value="Invoice">Invoice</option>
                <option value="CreditNote">Credit note</option>
              </select>
            </Field>
            <Field label="Number" error={err("number")}>
              <input
                className={input}
                value={doc.number}
                onChange={(e) => update({ number: e.target.value })}
              />
            </Field>
            <Field label="Currency" error={err("currency")}>
              <select
                className={input}
                value={doc.currency}
                onChange={(e) => update({ currency: e.target.value })}
              >
                {Object.keys(CURRENCIES).map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </Field>
            <Field label="Issue date" error={err("issueDate")}>
              <input
                type="date"
                className={input}
                value={doc.issueDate}
                onChange={(e) => update({ issueDate: e.target.value })}
              />
            </Field>
            <Field label={doc.kind === "Invoice" ? "Due date" : "Payment due date"} error={err("dueDate")}>
              <input
                type="date"
                className={input}
                value={doc.dueDate ?? ""}
                onChange={(e) => update({ dueDate: e.target.value })}
              />
            </Field>
            <Field
              label="Buyer reference"
              error={err("buyerReference")}
              help="PO number or contact; Peppol requires it."
            >
              <input
                className={input}
                value={doc.buyerReference}
                onChange={(e) => update({ buyerReference: e.target.value })}
              />
            </Field>
            {doc.kind === "CreditNote" && (
              <Field label="Invoice being credited" error={err("precedingInvoice")}>
                <input
                  className={input}
                  value={doc.precedingInvoice ?? ""}
                  onChange={(e) => update({ precedingInvoice: e.target.value })}
                />
              </Field>
            )}
            <Field label="IBAN for payment" help="Optional.">
              <input
                className={input}
                value={doc.iban ?? ""}
                onChange={(e) => update({ iban: e.target.value })}
              />
            </Field>
          </div>
        </Section>

        <div className="grid gap-10 md:grid-cols-2">
          <PartyForm title="Seller" who="seller" party={doc.seller} err={err} onChange={updateParty} />
          <PartyForm title="Buyer" who="buyer" party={doc.buyer} err={err} onChange={updateParty} />
        </div>

        <Section title="Lines">
          <div className="grid gap-6">
            {doc.lines.map((l, i) => (
              <fieldset
                key={i}
                className="grid gap-3 border-t border-stone-200 pt-4 sm:grid-cols-[1fr_1fr_1fr_1.6fr_0.8fr_auto] dark:border-stone-800"
              >
                <legend className="sr-only">Line {i + 1}</legend>
                <div className="sm:col-span-full">
                  <Field label={`Item ${i + 1}`} error={err(`lines.${i}.name`)}>
                    <input
                      className={input}
                      value={l.name}
                      onChange={(e) => updateLine(i, { name: e.target.value })}
                    />
                  </Field>
                </div>
                <Field label="Quantity" error={err(`lines.${i}.quantity`)}>
                  <input
                    inputMode="decimal"
                    className={input}
                    value={l.quantity}
                    onChange={(e) => updateLine(i, { quantity: e.target.value })}
                  />
                </Field>
                <Field label="Unit" error={err(`lines.${i}.unitCode`)}>
                  <select
                    className={input}
                    value={l.unitCode}
                    onChange={(e) => updateLine(i, { unitCode: e.target.value })}
                  >
                    {UNITS.map(([code, name]) => (
                      <option key={code} value={code}>
                        {name}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Unit price" error={err(`lines.${i}.price`)}>
                  <input
                    inputMode="decimal"
                    className={input}
                    value={l.price}
                    onChange={(e) => updateLine(i, { price: e.target.value })}
                  />
                </Field>
                <Field label="VAT">
                  <select
                    className={input}
                    value={l.category}
                    onChange={(e) => {
                      const category = e.target.value as VatCategory;
                      updateLine(i, {
                        category,
                        rate: category === "S" ? (l.rate === "0" ? "21" : l.rate) : "0",
                      });
                    }}
                  >
                    {Object.entries(VAT_CATEGORIES).map(([code, name]) => (
                      <option key={code} value={code}>
                        {name}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Rate %" error={err(`lines.${i}.rate`)}>
                  <input
                    inputMode="decimal"
                    className={input}
                    value={l.rate}
                    disabled={l.category !== "S"}
                    onChange={(e) => updateLine(i, { rate: e.target.value })}
                  />
                </Field>
                <div className="flex items-end justify-between gap-2">
                  <p className="pb-1.5 font-mono text-sm">{t ? format(t.lineNets[i]) : "…"}</p>
                  <button
                    type="button"
                    className="pb-1.5 text-sm text-stone-600 hover:text-red-700 disabled:opacity-40 dark:text-stone-400"
                    disabled={doc.lines.length === 1}
                    onClick={() => update({ lines: doc.lines.filter((_, j) => j !== i) })}
                  >
                    Remove
                  </button>
                </div>
              </fieldset>
            ))}
            <div>
              <button
                type="button"
                className={secondary}
                onClick={() =>
                  update({
                    lines: [
                      ...doc.lines,
                      { name: "", quantity: "1", unitCode: "C62", price: "0", category: "S", rate: "21" },
                    ],
                  })
                }
              >
                Add line
              </button>
            </div>
            {doc.lines.some((l) => l.category === "E") && (
              <Field
                label="VAT exemption reason"
                error={err("exemptionReason")}
                help="Shown on the invoice (BR-E-10)."
              >
                <input
                  className={input}
                  value={doc.exemptionReason ?? ""}
                  onChange={(e) => update({ exemptionReason: e.target.value })}
                />
              </Field>
            )}
            <Field label="Note" help="Optional free text.">
              <textarea
                rows={2}
                className={input}
                value={doc.note ?? ""}
                onChange={(e) => update({ note: e.target.value })}
              />
            </Field>
          </div>
        </Section>
      </div>

      <aside className="lg:sticky lg:top-6 lg:self-start">
        <div className="grid gap-6 rounded-md border border-stone-200 p-5 dark:border-stone-800">
          <h2 className="text-lg font-semibold">Summary</h2>
          {t ? (
            <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1.5 text-sm">
              <dt>Total without VAT</dt>
              <dd className="text-right font-mono">{format(t.taxExclusive)}</dd>
              {t.breakdown.map((b) => (
                <div key={`${b.category}-${format(b.rate)}`} className="contents">
                  <dt className="text-stone-600 dark:text-stone-400">
                    {b.category === "S" ? `VAT ${format(b.rate)} %` : VAT_CATEGORIES[b.category]} on{" "}
                    {format(b.taxable)}
                  </dt>
                  <dd className="text-right font-mono">{format(b.tax)}</dd>
                </div>
              ))}
              <dt className="mt-2 border-t border-stone-200 pt-2 font-semibold dark:border-stone-800">
                Amount due ({doc.currency})
              </dt>
              <dd className="mt-2 border-t border-stone-200 pt-2 text-right font-mono font-semibold dark:border-stone-800">
                {format(t.payable)}
              </dd>
            </dl>
          ) : (
            <p className="text-sm text-stone-600 dark:text-stone-400">Fix the lines to see totals.</p>
          )}

          {problems.length > 0 && <ProblemList problems={problems} />}

          <section
            className="grid gap-3 rounded-md border border-stone-300 p-3 text-sm dark:border-stone-700"
            aria-labelledby="approval-title"
          >
            <h3 id="approval-title" className="font-semibold">
              Final human checkpoint
            </h3>
            <p>
              Validate this exact invoice, confirm the facts and VAT, then approve. Any edit or new source
              invalidates approval. No invoice is sent externally.
            </p>
            {pending && <p role="status">Resolve the staged proposal before validating or exporting.</p>}
            <label className="flex items-start gap-2">
              <input
                type="checkbox"
                checked={commercialConfirmed}
                onChange={(e) => {
                  confirmationCounter.current++;
                  setApproval(null);
                  setConfirmed({ key, commercial: e.target.checked, vat: vatConfirmed });
                }}
              />
              I checked the customer, agreed work, quantities, prices and identifiers.
            </label>
            <label className="flex items-start gap-2">
              <input
                type="checkbox"
                checked={vatConfirmed}
                onChange={(e) => {
                  confirmationCounter.current++;
                  setApproval(null);
                  setConfirmed({ key, commercial: commercialConfirmed, vat: e.target.checked });
                }}
              />
              I confirm the VAT treatment from my records or adviser, not from AI.
            </label>
            <button type="button" className={primary} disabled={!canApprove || approving} onClick={approve}>
              {approving ? "Recording approval…" : "Approve reviewed invoice"}
            </button>
            <p role="status">
              {canExport
                ? "Approved for export. Review evidence is available below."
                : "Export locked until this invoice passes validation and you approve it."}
            </p>
            {approvalError && <p role="alert">{approvalError}</p>}
          </section>

          <div className="grid gap-2">
            <button
              type="button"
              className={primary}
              disabled={!canExport}
              onClick={() => canExport && xml && download(`${fileBase}.xml`, xml, "application/xml")}
            >
              Download XML
            </button>
            <button type="button" className={secondary} disabled={!canExport} onClick={downloadPdf}>
              Download PDF
            </button>
            <button
              type="button"
              className={secondary}
              disabled={problems.length > 0 || shown.kind === "loading" || pending}
              onClick={runCheck}
            >
              {shown.kind === "loading" ? "Checking…" : "Check with official rules"}
            </button>
            <button
              type="button"
              className={secondary}
              disabled={!canExport}
              onClick={() =>
                canExport &&
                approval &&
                download(
                  `${fileBase}-review.json`,
                  JSON.stringify(approval.record, null, 2),
                  "application/json",
                )
              }
            >
              Download review evidence
            </button>
            {accountsEnabled && canExport && xml && t && (
              <SaveButton
                number={doc.number}
                kind={doc.kind}
                currency={doc.currency}
                payable={t.payable}
                xml={xml}
                verdict={shown.kind === "done" ? shown.result : null}
                className={secondary}
              />
            )}
          </div>

          <div aria-live="polite">
            <CheckResult state={shown} />
          </div>

          <button
            type="button"
            className="justify-self-start text-sm text-stone-600 underline hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100"
            onClick={() => saveDraft(null)}
          >
            Start again from the example
          </button>
        </div>
      </aside>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-4 text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function Field({
  label,
  error,
  help,
  children,
}: {
  label: string;
  error?: string;
  help?: string;
  children: React.ReactElement<{ "aria-invalid"?: boolean }>;
}) {
  return (
    <label className="grid content-start gap-1.5 text-sm">
      <span className="font-medium">{label}</span>
      {children}
      {help && !error && <span className="text-xs text-stone-600 dark:text-stone-400">{help}</span>}
      {error && <span className="text-xs text-red-700 dark:text-red-400">{error}</span>}
    </label>
  );
}

function PartyForm({
  title,
  who,
  party,
  err,
  onChange,
}: {
  title: string;
  who: "seller" | "buyer";
  party: Party;
  err: (f: string) => string | undefined;
  onChange: (who: "seller" | "buyer", patch: Partial<Party>) => void;
}) {
  const f = (key: keyof Party, label: string, help?: string) => (
    <Field label={label} error={err(`${who}.${key}`)} help={help}>
      <input
        className={input}
        value={party[key] ?? ""}
        onChange={(e) => onChange(who, { [key]: e.target.value })}
      />
    </Field>
  );
  return (
    <Section title={title}>
      <div className="grid gap-3">
        {f("name", "Legal name")}
        {f("street", "Street")}
        <div className="grid grid-cols-[1fr_2fr_5rem] gap-3">
          {f("postalZone", "Postcode")}
          {f("city", "City")}
          {f("country", "Country", "ISO code")}
        </div>
        {f("vatId", "VAT number")}
        {f("legalId", "Company registration number", "Optional. Written to the XML as the legal ID.")}
        <div className="grid grid-cols-[6rem_1fr] gap-3">
          {f("endpointScheme", "Scheme", "e.g. 0208")}
          {f("endpointId", "Peppol address")}
        </div>
      </div>
    </Section>
  );
}

function ProblemList({ problems }: { problems: Problem[] }) {
  return (
    <div className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-100">
      <p className="font-medium">
        {problems.length} thing{problems.length === 1 ? "" : "s"} to fix before download
      </p>
      <ul className="mt-1 list-disc pl-5">
        {problems.slice(0, 6).map((p) => (
          <li key={p.field}>{p.message}</li>
        ))}
      </ul>
    </div>
  );
}

type CheckState =
  | { kind: "idle" }
  | { kind: "loading"; xml: string; key: string }
  | { kind: "done"; result: ValidationResult; xml: string; key: string }
  | { kind: "error"; message: string; xml: string; key: string };

function CheckResult({ state }: { state: CheckState }) {
  if (state.kind === "idle" || state.kind === "loading") return null;
  const r = state.kind === "done" ? state.result : null;
  const ok = r?.ok && r.valid;
  const errors = r?.ok ? r.failures.filter((f) => f.severity === "error") : [];
  return (
    <div
      className={`rounded-md border p-3 text-sm ${ok ? "border-emerald-300 bg-emerald-50 text-emerald-950 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-100" : "border-red-300 bg-red-50 text-red-950 dark:border-red-900 dark:bg-red-950 dark:text-red-100"}`}
    >
      <p className="font-medium">
        {state.kind === "error"
          ? state.message
          : !r?.ok
            ? r?.error
            : ok
              ? "Passes every EN 16931 and Peppol BIS 3.0 business rule."
              : `Fails ${errors.length} business rule${errors.length === 1 ? "" : "s"}.`}
      </p>
      {errors.length > 0 && (
        <ul className="mt-1 grid gap-1">
          {errors.slice(0, 5).map((f, i) => (
            <li key={`${f.id}-${i}`}>
              <span className="font-mono">{f.id}</span> {f.message}
            </li>
          ))}
        </ul>
      )}
      <p className="mt-2 text-xs opacity-80">Not legal or tax advice.</p>
    </div>
  );
}
