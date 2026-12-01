"use client";

import { useRef, useState } from "react";
import type { RuleFailure, ValidationResult } from "@/validate/types";

type State =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "done"; result: ValidationResult }
  | { kind: "error"; message: string };

const MAX_BYTES = 2 * 1024 * 1024;

export function ValidateForm() {
  const [xml, setXml] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const [state, setState] = useState<State>({ kind: "idle" });
  // Bumped on every edit, upload and check: a slow file read or response only applies if nothing
  // changed since it started, so the verdict always describes the XML in the form.
  const version = useRef(0);

  async function onFile(file: File | undefined) {
    if (!file) return;
    if (file.size > MAX_BYTES) {
      setState({ kind: "error", message: "The file is larger than 2 MB." });
      return;
    }
    const v = ++version.current;
    const text = await file.text();
    if (v !== version.current) return;
    setFileName(file.name);
    setXml(text);
    setState({ kind: "idle" });
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const v = ++version.current;
    setState({ kind: "loading" });
    try {
      const res = await fetch("/api/validate", {
        method: "POST",
        headers: { "content-type": "application/xml" },
        body: xml,
      });
      const body = (await res.json().catch(() => null)) as ValidationResult | null;
      if (!body) throw new Error(`The server answered ${res.status}.`);
      if (v === version.current) setState({ kind: "done", result: body });
    } catch (err) {
      if (v === version.current)
        setState({ kind: "error", message: err instanceof Error ? err.message : "Request failed." });
    }
  }

  return (
    <div className="mt-8 grid gap-10">
      <form onSubmit={submit} className="grid gap-4">
        <div className="grid gap-2">
          <label htmlFor="xml" className="text-sm font-medium">
            UBL XML
          </label>
          <textarea
            id="xml"
            value={xml}
            onChange={(e) => {
              version.current++;
              setXml(e.target.value);
              setFileName(null);
              setState({ kind: "idle" });
            }}
            rows={12}
            spellCheck={false}
            placeholder={'<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2">'}
            className="w-full rounded-md border border-stone-300 bg-white p-3 font-mono text-xs leading-relaxed text-stone-900 placeholder:text-stone-500 focus:outline-2 focus:outline-emerald-700 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100 dark:placeholder:text-stone-400"
          />
          <p className="text-sm text-stone-600 dark:text-stone-400">
            Up to 2 MB. Invoices with several hundred lines can take up to 30 seconds.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={!xml.trim() || state.kind === "loading"}
            className="rounded-md bg-emerald-800 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-900 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50"
          >
            {state.kind === "loading" ? "Checking…" : "Check invoice"}
          </button>
          <label className="cursor-pointer rounded-md border border-stone-300 px-4 py-2.5 text-sm font-medium hover:bg-stone-100 dark:border-stone-700 dark:hover:bg-stone-900">
            Upload file
            <input
              type="file"
              accept=".xml,application/xml,text/xml"
              className="sr-only"
              onChange={(e) => onFile(e.target.files?.[0])}
            />
          </label>
          {fileName && <span className="text-sm text-stone-600 dark:text-stone-400">{fileName}</span>}
        </div>
      </form>

      <section aria-live="polite">
        {state.kind === "loading" && (
          <div className="grid gap-3" aria-hidden>
            <div className="h-6 w-56 animate-pulse rounded bg-stone-200 dark:bg-stone-800" />
            <div className="h-16 animate-pulse rounded bg-stone-200 dark:bg-stone-800" />
          </div>
        )}
        {state.kind === "error" && (
          <Notice tone="error" title="Could not check the invoice" body={state.message} />
        )}
        {state.kind === "done" && <Result result={state.result} />}
      </section>
    </div>
  );
}

function Notice({ tone, title, body }: { tone: "error" | "ok"; title: string; body: string }) {
  const cls =
    tone === "error"
      ? "border-red-300 bg-red-50 text-red-900 dark:border-red-900 dark:bg-red-950 dark:text-red-200"
      : "border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-200";
  return (
    <div className={`rounded-md border p-4 ${cls}`}>
      <p className="font-medium">{title}</p>
      <p className="mt-1 text-sm">{body}</p>
      <p className="mt-3 text-xs opacity-80">Not legal or tax advice.</p>
    </div>
  );
}

function Result({ result }: { result: ValidationResult }) {
  if (!result.ok) return <Notice tone="error" title="The document was not checked" body={result.error} />;
  const errors = result.failures.filter((f) => f.severity === "error");
  const warnings = result.failures.filter((f) => f.severity === "warning");
  return (
    <div className="grid gap-6">
      <Notice
        tone={result.valid ? "ok" : "error"}
        title={
          result.valid
            ? `This ${result.documentType} passes every business rule that ran.`
            : `This ${result.documentType} fails ${errors.length} business rule${errors.length === 1 ? "" : "s"}.`
        }
        body={`${errors.length} error${errors.length === 1 ? "" : "s"}, ${warnings.length} warning${warnings.length === 1 ? "" : "s"}. Checked in ${result.durationMs} ms.`}
      />
      {errors.length > 0 && <FailureList title="Errors" items={errors} />}
      {warnings.length > 0 && <FailureList title="Warnings" items={warnings} />}
      <div className="text-sm text-stone-600 dark:text-stone-400">
        <p>Rule sets: {result.ruleSets.join("; ")}.</p>
        <p className="mt-1">{result.scope}</p>
      </div>
    </div>
  );
}

function FailureList({ title, items }: { title: string; items: RuleFailure[] }) {
  return (
    <div>
      <h2 className="text-lg font-semibold">{title}</h2>
      <ul className="mt-3 grid gap-4">
        {items.map((f, i) => (
          <li key={`${f.id}-${i}`} className="grid gap-1 md:grid-cols-[12rem_1fr]">
            <span className="font-mono text-sm font-medium">{f.id}</span>
            <div>
              <p className="text-sm">{f.message}</p>
              <p className="mt-0.5 font-mono text-xs break-all text-stone-500 dark:text-stone-400">
                {f.location}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
