/**
 * In-app validation layer (layer 1).
 *
 * Runs the official CEN EN 16931 and Peppol BIS Billing 3.0 Schematron rules, compiled from the
 * official XSLT artifacts to SaxonJS SEF (see factory/scripts/fetch-artifacts.ts), against a UBL
 * document. The KoSIT validator runs the same XSLT bytes in CI as the reference oracle (layer 2).
 *
 * Server-only: reads the SEF files from disk.
 */
import path from "node:path";
// The worker loads saxon-js by path, which file tracing cannot follow. This import makes Next
// ship saxon-js and its dependencies (axios) with the function. ponytail: costs one load of
// saxon-js on the main thread at cold start.
import "saxon-js";
import type { RuleFailure, ValidationResult } from "./types";
import { BusyError, createPool, TimeoutError, TIMEOUT_MS } from "./worker-pool";

export const MAX_XML_BYTES = 2 * 1024 * 1024;

const UBL_NS: Record<string, "Invoice" | "CreditNote"> = {
  "urn:oasis:names:specification:ubl:schema:xsd:Invoice-2": "Invoice",
  "urn:oasis:names:specification:ubl:schema:xsd:CreditNote-2": "CreditNote",
};

const RULE_SETS = [
  {
    layer: "EN16931" as const,
    file: "cen-ubl.sef.json",
    label: "CEN EN 16931 UBL (Peppol BIS 3.0.21 bundle)",
  },
  { layer: "PEPPOL" as const, file: "peppol-ubl.sef.json", label: "Peppol BIS Billing 3.0.21" },
];

export const SCOPE_NOTE =
  "Checks the official EN 16931 and Peppol BIS 3.0 business rules (Schematron). " +
  "XML Schema (XSD) structure is checked by the KoSIT reference validator in CI, not on this page.";

let pool: ReturnType<typeof createPool> | null = null;

function rulePool() {
  // Shipped via outputFileTracingIncludes in next.config.ts.
  pool ??= createPool(
    RULE_SETS.map((r) => path.join(/*turbopackIgnore: true*/ process.cwd(), "artifacts", "sef", r.file)),
    Object.keys(UBL_NS),
  );
  return pool;
}

/** Turns "/*:Invoice[namespace-uri()='…'][1]/*:TaxTotal[namespace-uri()='…'][1]" into "/Invoice/TaxTotal". */
export function simplifyLocation(xpath: string): string {
  return xpath.replace(/\*:([A-Za-z0-9_-]+)\[namespace-uri\(\)='[^']*'\]/g, "$1").replace(/\[1\]/g, "");
}

/**
 * Value of attribute `name` in a start tag's attribute text, or undefined.
 * One linear pass with indexOf: no regex, so a crafted multi-MB root tag cannot cause backtracking.
 */
export function attributeValue(attrs: string, name: string): string | undefined {
  let i = 0;
  const n = attrs.length;
  const isSpace = (c: string) => c === " " || c === "\t" || c === "\n" || c === "\r";
  while (i < n) {
    while (i < n && isSpace(attrs[i])) i++;
    const start = i;
    while (i < n && attrs[i] !== "=" && !isSpace(attrs[i])) i++;
    const attr = attrs.slice(start, i);
    while (i < n && isSpace(attrs[i])) i++;
    if (attrs[i] !== "=") {
      if (i === start) i++; // stray character: step over it
      continue;
    }
    i++;
    while (i < n && isSpace(attrs[i])) i++;
    const quote = attrs[i];
    if (quote !== '"' && quote !== "'") return undefined;
    const end = attrs.indexOf(quote, i + 1);
    if (end < 0) return undefined;
    if (attr === name) return attrs.slice(i + 1, end);
    i = end + 1;
  }
  return undefined;
}

/** Cheap structural checks before the document reaches the XML parser. */
export function precheck(xml: string): { documentType: "Invoice" | "CreditNote" } | { error: string } {
  if (Buffer.byteLength(xml, "utf8") > MAX_XML_BYTES) {
    return { error: `File is larger than ${MAX_XML_BYTES / 1024 / 1024} MB.` };
  }
  // No DTDs at all: blocks XXE and entity-expansion attacks before parsing.
  if (/<!DOCTYPE|<!ENTITY/i.test(xml)) {
    return { error: "Documents with a DOCTYPE or ENTITY declaration are not accepted." };
  }
  // The document element must be the first element: skip the BOM, XML declaration,
  // processing instructions and comments, so a tag inside a comment cannot pose as the root.
  const prolog = xml.replace(/^\uFEFF/, "").replace(/^(?:\s+|<\?[\s\S]*?\?>|<!--[\s\S]*?-->)*/, "");
  const root = /^<(?:([A-Za-z_][\w.-]*):)?(Invoice|CreditNote)\b([^>]*)>/.exec(prolog);
  if (!root) return { error: "Not a UBL Invoice or CreditNote document." };
  const [, prefix, local, attrs] = root;
  // Compare attribute names as plain strings: no regex is built from document text.
  const nsAttr = prefix ? `xmlns:${prefix}` : "xmlns";
  const ns = attributeValue(attrs, nsAttr);
  if (!ns || UBL_NS[ns] !== local) {
    return { error: `Root element ${local} is not in the UBL 2.1 ${local} namespace.` };
  }
  return { documentType: local as "Invoice" | "CreditNote" };
}

export async function validateUbl(xml: string): Promise<ValidationResult> {
  const pre = precheck(xml);
  if ("error" in pre) return { ok: false, error: pre.error };

  const started = Date.now();
  const failures: RuleFailure[] = [];
  let res;
  try {
    res = await rulePool()(xml);
  } catch (err) {
    if (err instanceof BusyError)
      return { ok: false, busy: true, error: "The validator is busy. Try again in a moment." };
    if (err instanceof TimeoutError) {
      return {
        ok: false,
        busy: true,
        error: `Validation took longer than ${TIMEOUT_MS / 1000} s and was stopped.`,
      };
    }
    throw err;
  }
  if (!res.ok) return { ok: false, error: `The XML could not be parsed: ${res.error}` };
  // Authoritative root check on the parsed document: precheck is only a cheap text filter.
  if (UBL_NS[res.root[0]] !== res.root[1] || res.root[1] !== pre.documentType) {
    return { ok: false, error: "The root element is not a UBL 2.1 Invoice or CreditNote." };
  }
  res.sets.forEach((raw, i) => {
    for (const f of raw) {
      failures.push({
        id: f.id,
        severity: f.flag === "warning" ? "warning" : "error",
        message: f.text.replace(/^\[[^\]]+\]-?\s*/, ""),
        location: simplifyLocation(f.location),
        layer: RULE_SETS[i].layer,
      });
    }
  });
  return {
    ok: true,
    valid: !failures.some((f) => f.severity === "error"),
    documentType: pre.documentType,
    failures,
    ruleSets: RULE_SETS.map((r) => r.label),
    scope: SCOPE_NOTE,
    durationMs: Date.now() - started,
  };
}
