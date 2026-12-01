/**
 * In-app validation layer (layer 1).
 *
 * Runs the official CEN EN 16931 and Peppol BIS Billing 3.0 Schematron rules, compiled from the
 * official XSLT artifacts to SaxonJS SEF (see factory/scripts/fetch-artifacts.ts), against a UBL
 * document. The KoSIT validator runs the same XSLT bytes in CI as the reference oracle (layer 2).
 *
 * Server-only: reads the SEF files from disk.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import SaxonJS from "saxon-js";
import type { RuleFailure, ValidationResult } from "./types";

export const MAX_XML_BYTES = 2 * 1024 * 1024;

const SVRL_NS = "http://purl.oclc.org/dsdl/svrl";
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

let cache: { layer: RuleFailure["layer"]; label: string; sef: unknown }[] | null = null;

function loadRuleSets() {
  if (!cache) {
    cache = RULE_SETS.map((r) => ({
      layer: r.layer,
      label: r.label,
      // Shipped via outputFileTracingIncludes in next.config.ts, so tracing can skip this call.
      sef: JSON.parse(
        readFileSync(/*turbopackIgnore: true*/ path.join(process.cwd(), "artifacts", "sef", r.file), "utf8"),
      ),
    }));
  }
  return cache;
}

/** Turns "/*:Invoice[namespace-uri()='…'][1]/*:TaxTotal[namespace-uri()='…'][1]" into "/Invoice/TaxTotal". */
export function simplifyLocation(xpath: string): string {
  return xpath.replace(/\*:([A-Za-z0-9_-]+)\[namespace-uri\(\)='[^']*'\]/g, "$1").replace(/\[1\]/g, "");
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
  const nsAttr = prefix ? `xmlns:${prefix}` : "xmlns";
  const ns = new RegExp(`${nsAttr}\\s*=\\s*["']([^"']+)["']`).exec(attrs)?.[1];
  if (!ns || UBL_NS[ns] !== local) {
    return { error: `Root element ${local} is not in the UBL 2.1 ${local} namespace.` };
  }
  return { documentType: local as "Invoice" | "CreditNote" };
}

type RawFailure = { id: string; flag: string; location: string; text: string };

export function validateUbl(xml: string): ValidationResult {
  const pre = precheck(xml);
  if ("error" in pre) return { ok: false, error: pre.error };

  // Authoritative root check on the parsed document: precheck is only a cheap text filter.
  let root: string[];
  try {
    root = SaxonJS.XPath.evaluate("parse-xml($xml)/*/(namespace-uri(), local-name())", null, {
      params: { xml },
      resultForm: "array",
    }) as string[];
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return { ok: false, error: `The XML could not be parsed: ${msg.split("\n")[0]}` };
  }
  if (UBL_NS[root[0]] !== root[1] || root[1] !== pre.documentType) {
    return { ok: false, error: "The root element is not a UBL 2.1 Invoice or CreditNote." };
  }

  const started = Date.now();
  const failures: RuleFailure[] = [];
  const ruleSets = loadRuleSets();
  for (const rs of ruleSets) {
    let svrl: unknown;
    try {
      svrl = SaxonJS.transform(
        { stylesheetInternal: rs.sef, sourceText: xml, destination: "document" },
        "sync",
      ).principalResult;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      return { ok: false, error: `The XML could not be parsed: ${msg.split("\n")[0]}` };
    }
    const raw = SaxonJS.XPath.evaluate(
      "//svrl:failed-assert ! map{'id': string(@id), 'flag': string(@flag), 'location': string(@location), 'text': normalize-space(svrl:text)}",
      svrl,
      { namespaceContext: { svrl: SVRL_NS }, resultForm: "array" },
    ) as RawFailure[];
    for (const f of raw) {
      failures.push({
        id: f.id,
        severity: f.flag === "warning" ? "warning" : "error",
        message: f.text.replace(/^\[[^\]]+\]-?\s*/, ""),
        location: simplifyLocation(f.location),
        layer: rs.layer,
      });
    }
  }
  return {
    ok: true,
    valid: !failures.some((f) => f.severity === "error"),
    documentType: pre.documentType,
    failures,
    ruleSets: ruleSets.map((r) => r.label),
    scope: SCOPE_NOTE,
    durationMs: Date.now() - started,
  };
}
