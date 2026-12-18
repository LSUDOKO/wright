"use client";

import { useEffect, useRef, useState } from "react";
import {
  applyPatch,
  MAX_PROMPT_CHARS,
  parseProposal,
  patchFields,
  type AiUsage,
  type Proposal,
  type ReviewContext,
} from "@/ai/draft";
import { SAMPLE_SOURCE, SAMPLE_PROPOSAL, SAMPLE_USAGE } from "@/ai/sample";
import { VAT_CATEGORIES, type VatCategory } from "@/tax/categories";
import { sampleInvoice } from "@/ubl/sample";
import { getDraftRevision, getSnapshot, parseDraft, saveDraft } from "./draft-store";

const input =
  "w-full rounded-md border border-stone-300 bg-white px-2.5 py-1.5 text-sm text-stone-900 focus:outline-2 focus:outline-cobalt dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100";

type Staged = { proposal: Proposal; usage: AiUsage; revision: number };

export function AiFill({
  liveEnabled,
  onReview,
}: {
  liveEnabled: boolean;
  onReview: (review: ReviewContext) => void;
}) {
  const [text, setText] = useState("");
  const [staged, setStaged] = useState<Staged | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [category, setCategory] = useState<VatCategory | "">("");
  const [rate, setRate] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [challenge, setChallenge] = useState("");
  const latest = useRef(0);
  useEffect(() => () => void latest.current++, []);

  function resetReview(source: string) {
    latest.current++;
    setText(source);
    setStaged(null);
    setLoading(false);
    setConfirmed(false);
    setMessage("");
    setChallenge("");
    onReview({ source, decision: "manual" });
  }

  function sample() {
    resetReview(SAMPLE_SOURCE);
    setStaged({ proposal: SAMPLE_PROPOSAL, usage: SAMPLE_USAGE, revision: getDraftRevision() });
    onReview({ source: SAMPLE_SOURCE, proposal: SAMPLE_PROPOSAL, usage: SAMPLE_USAGE, decision: "pending" });
    setMessage("Synthetic fixture loaded. This is not live AI inference; the invoice is unchanged.");
  }

  async function propose() {
    const id = ++latest.current;
    const revision = getDraftRevision();
    setStaged(null);
    setConfirmed(false);
    setLoading(true);
    setMessage("");
    onReview({ source: text, decision: "pending" });
    try {
      const res = await fetch("/api/draft", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const body = (await res.json().catch(() => null)) as
        ({ ok: true; usage: AiUsage } & Proposal) | { ok: false; error: string } | null;
      if (!body) throw new Error(`The server answered ${res.status}.`);
      if (!body.ok) throw new Error(body.error);
      const checked = parseProposal(JSON.stringify({ patch: body.patch, evidence: body.evidence }), text);
      if (!checked.ok) throw new Error(checked.error);
      if (id !== latest.current) return;
      if (revision !== getDraftRevision())
        throw new Error("The invoice changed while the model worked. Request a fresh proposal.");
      setStaged({ proposal: checked.proposal, usage: body.usage, revision });
      onReview({ source: text, proposal: checked.proposal, usage: body.usage, decision: "pending" });
      setMessage("Source-checked proposal ready. Nothing has been applied. Challenge it before continuing.");
    } catch (e) {
      if (id !== latest.current) return;
      const error = e instanceof Error ? e.message : "Request failed.";
      setMessage(error);
      onReview({ source: text, decision: "error" });
    } finally {
      if (id === latest.current) setLoading(false);
    }
  }

  function apply() {
    if (!staged) return;
    if (staged.revision !== getDraftRevision()) {
      setMessage(
        "This proposal is stale because the invoice changed. Reject it or request a fresh proposal.",
      );
      return;
    }
    const lines = staged.proposal.patch.lines;
    if (lines && (!category || !confirmed || (category === "S" && !/^\d+(\.\d+)?$/.test(rate)))) return;
    const doc = parseDraft(getSnapshot()) ?? sampleInvoice();
    saveDraft(applyPatch(doc, staged.proposal.patch, category ? { category, rate } : undefined));
    onReview({ source: text, ...staged, decision: "applied", challenge });
    setStaged(null);
    setMessage(
      "Reviewed proposal applied. Edit any remaining details below, validate, then approve the final invoice.",
    );
  }

  function reject() {
    if (!staged) return;
    onReview({
      source: text,
      proposal: staged.proposal,
      usage: staged.usage,
      decision: "rejected",
      challenge: challenge || "Founder rejected the proposal.",
    });
    setStaged(null);
    setMessage(
      "Proposal rejected. Your invoice was not changed. Edit manually or request a different proposal.",
    );
  }

  const needsVat = Boolean(staged?.proposal.patch.lines);
  const canApply = !needsVat || (category && confirmed && (category !== "S" || /^\d+(\.\d+)?$/.test(rate)));
  return (
    <section className="rounded-xl border border-cobalt/50 p-4" aria-labelledby="agent-title">
      <h2 id="agent-title" className="text-lg font-semibold">
        Founder invoice agent
      </h2>
      <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">
        Paste agreed work terms. The agent extracts commercial facts with exact source quotes, never decides
        VAT or calculates money. Review or reject its proposal before applying it; final export requires
        validation and your approval. Live mode sends this text to Groq. Use synthetic or redacted data; leave
        out personal information.
      </p>
      {!liveEnabled && (
        <p className="mt-2 text-sm">
          Live AI is not configured. The labeled synthetic sample and manual workflow are available at no
          cost.
        </p>
      )}
      <label className="mt-3 grid gap-1.5 text-sm">
        <span className="font-medium">Agreed work terms</span>
        <textarea
          rows={5}
          className={input}
          maxLength={MAX_PROMPT_CHARS}
          placeholder={SAMPLE_SOURCE}
          value={text}
          onChange={(e) => resetReview(e.target.value)}
        />
      </label>
      <div className="mt-3 flex flex-wrap gap-3">
        <button
          type="button"
          className="btn-glass btn-sm"
          disabled={!liveEnabled || !text.trim() || loading}
          onClick={propose}
        >
          {loading ? "Extracting…" : "Propose with free AI"}
        </button>
        <button type="button" className="btn-glass btn-light btn-sm" onClick={sample}>
          Load synthetic proposal (not live AI)
        </button>
      </div>
      <p role="status" className="mt-3 text-sm">
        {message}
      </p>
      {staged && (
        <div className="mt-5 grid gap-4">
          <h3 className="font-semibold">Human checkpoint: challenge the proposal</h3>
          <p className="text-sm">
            Mode:{" "}
            {staged.usage.mode === "live"
              ? "Live free-model inference"
              : "Synthetic fixture — not live inference"}
            . Model: {staged.usage.model}. Calls: {staged.usage.calls}. Tokens:{" "}
            {staged.usage.promptTokens ?? "unreported"} input /{" "}
            {staged.usage.completionTokens ?? "unreported"} output.
          </p>
          <div className="max-h-80 overflow-auto">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Proposed fields and exact source excerpts</caption>
              <thead>
                <tr>
                  <th className="p-2">Field</th>
                  <th className="p-2">Proposal</th>
                  <th className="p-2">Source excerpt</th>
                </tr>
              </thead>
              <tbody>
                {patchFields(staged.proposal.patch).map(({ field, value }) => (
                  <tr key={field} className="border-t border-stone-200 dark:border-stone-700">
                    <th scope="row" className="p-2 font-normal">
                      {field}
                    </th>
                    <td className="p-2">{value}</td>
                    <td className="p-2">
                      <q>{staged.proposal.evidence.find((e) => e.field === field)?.quote}</q>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <label className="grid gap-1 text-sm">
            What did you challenge or correct?
            <textarea
              className={input}
              maxLength={500}
              rows={2}
              value={challenge}
              onChange={(e) => setChallenge(e.target.value)}
            />
          </label>
          {needsVat && (
            <fieldset className="grid gap-3 rounded-md border border-stone-300 p-3 dark:border-stone-700">
              <legend className="px-1 text-sm font-semibold">
                VAT is your decision, not the model&apos;s
              </legend>
              <label className="grid gap-1 text-sm">
                Your VAT treatment for these lines
                <select
                  className={input}
                  value={category}
                  onChange={(e) => {
                    setCategory(e.target.value as VatCategory | "");
                    setConfirmed(false);
                  }}
                >
                  <option value="">Choose your confirmed treatment</option>
                  {Object.entries(VAT_CATEGORIES).map(([code, label]) => (
                    <option key={code} value={code}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              {category === "S" && (
                <label className="grid gap-1 text-sm">
                  Your confirmed VAT rate %
                  <input
                    className={input}
                    inputMode="decimal"
                    maxLength={30}
                    value={rate}
                    onChange={(e) => {
                      setRate(e.target.value);
                      setConfirmed(false);
                    }}
                  />
                </label>
              )}
              <label className="flex items-start gap-2 text-sm">
                <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />
                I confirm this VAT treatment from my own records or adviser, not from AI.
              </label>
              <p className="text-xs">
                This treatment applies to all proposed lines; you can edit individual lines below. Not legal
                or tax advice.
              </p>
            </fieldset>
          )}
          <div className="flex flex-wrap gap-3">
            <button type="button" className="btn-glass btn-sm" disabled={!canApply} onClick={apply}>
              Apply reviewed proposal
            </button>
            <button type="button" className="btn-glass btn-light btn-sm" onClick={reject}>
              Reject proposal
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
