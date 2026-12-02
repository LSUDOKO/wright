"use client";

import { useEffect, useRef, useState } from "react";
import { applyPatch, MAX_PROMPT_CHARS, type DraftPatch } from "@/ai/draft";
import { sampleInvoice } from "@/ubl/sample";
import { getSnapshot, parseDraft, saveDraft } from "./draft-store";

/** Optional: describe the invoice in words, an AI model proposes the fields, you review them. */
export function AiFill() {
  const [text, setText] = useState("");
  const [state, setState] = useState<
    { kind: "idle" | "loading" | "done" } | { kind: "error"; message: string }
  >({
    kind: "idle",
  });
  const latest = useRef(0);
  // Leaving the page drops any answer still on its way.
  useEffect(() => () => void latest.current++, []);

  async function fill() {
    const id = ++latest.current;
    const startedWith = getSnapshot();
    setState({ kind: "loading" });
    let next: typeof state;
    try {
      const res = await fetch("/api/draft", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const body = (await res.json().catch(() => null)) as
        { ok: true; patch: DraftPatch } | { ok: false; error: string } | null;
      if (!body) throw new Error(`The server answered ${res.status}.`);
      if (!body.ok) throw new Error(body.error);
      if (id !== latest.current) return; // a newer request owns the result
      // The draft was reset ("Start again") while waiting: do not refill it.
      if (startedWith !== null && getSnapshot() === null) {
        setState({ kind: "idle" });
        return;
      }
      // Merge into the draft as it is now, so edits made while waiting are kept where the AI is silent.
      saveDraft(applyPatch(parseDraft(getSnapshot()) ?? sampleInvoice(), body.patch));
      next = { kind: "done" };
    } catch (e) {
      next = { kind: "error", message: e instanceof Error ? e.message : "Request failed." };
    }
    if (id === latest.current) setState(next);
  }

  return (
    <section className="rounded-xl border border-dashed border-cobalt/50 p-4">
      <h2 className="text-lg font-semibold">Fill with AI (optional)</h2>
      <p className="mt-1 max-w-[65ch] text-sm text-stone-600 dark:text-stone-400">
        Describe the invoice in your own words. The text is sent to Groq to propose the buyer, lines and VAT
        category; nothing else leaves your browser. Leave out personal data. Your seller details are never
        changed, totals and VAT are calculated here, and the official rules still check the result. Review
        every field.
      </p>
      <label className="mt-3 grid gap-1.5 text-sm">
        <span className="font-medium">What is this invoice for?</span>
        <textarea
          className="min-h-20 w-full rounded-md border border-stone-300 bg-white px-2.5 py-1.5 text-sm text-stone-900 focus:outline-2 focus:outline-cobalt dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
          maxLength={MAX_PROMPT_CHARS}
          placeholder="Invoice Aurelia Bakery BV in Ghent, Belgium: 10 hours of design at 85 EUR and one stock photo licence at 120 EUR, 21% VAT."
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </label>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button
          type="button"
          className="btn-glass btn-sm"
          disabled={!text.trim() || state.kind === "loading"}
          onClick={fill}
        >
          {state.kind === "loading" ? "Filling…" : "Fill the invoice"}
        </button>
        <p role="status" className="text-sm">
          {state.kind === "done" && "Fields filled. Review them below, then check with the official rules."}
          {state.kind === "error" && <span className="text-red-700 dark:text-red-400">{state.message}</span>}
        </p>
      </div>
    </section>
  );
}
