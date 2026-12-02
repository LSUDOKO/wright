/**
 * Business-rule coverage: which official rules have a fixture under fixtures/rules/<RULE-ID>/.
 *
 * Reads every `<svrl:failed-assert>` from the two pinned Schematron XSLTs (paths in
 * artifacts/artifacts.lock.json `xslt.cen` / `xslt.peppol`) and takes its `id` and `flag`
 * attributes and its `<svrl:text>` message. A rule is covered when
 * fixtures/rules/<RULE-ID>/scenario.json exists. It is `appOnly` when one of its files is marked
 * `appOnly` there: the KoSIT oracle cannot see that rule fail, only the in-app validator does
 * (AGENTS.md rule 4). Both counts are reported, so coverage never overstates what KoSIT verified.
 *
 * Writes coverage.json (repo root) and docs/factory/coverage.svg. Deterministic: no timestamps,
 * so regenerating without changes gives a clean diff.
 *
 * Usage: pnpm coverage   (run `pnpm artifacts` first)
 */
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(__dirname, "../..");
const ART = path.join(ROOT, "artifacts");
const FIXTURES = path.join(ROOT, "fixtures", "rules");

export type Layer = "EN16931" | "PEPPOL";
export type Rule = {
  id: string;
  layer: Layer;
  severity: "fatal" | "warning";
  covered: boolean;
  appOnly: boolean;
};
export type Extracted = { id: string; severity: "fatal" | "warning"; text: string };

const ENTITIES: Record<string, string> = { lt: "<", gt: ">", amp: "&", quot: '"', apos: "'" };
/** Removes every <...> span (character scan, not a regex: no partial tag can survive). */
export function stripTags(s: string): string {
  let out = "";
  let inTag = false;
  for (const ch of s) {
    if (ch === "<") inTag = true;
    else if (ch === ">" && inTag) inTag = false;
    else if (!inTag) out += ch;
  }
  return out;
}
const decode = (s: string) => s.replace(/&(lt|gt|amp|quot|apos);/g, (_, e: string) => ENTITIES[e]);

/** Every failed-assert in a compiled Schematron XSLT. Throws on anything it cannot read. */
export function extractRules(xslt: string, source: string): Extracted[] {
  const blocks = xslt.match(/<svrl:failed-assert\b[\s\S]*?<\/svrl:failed-assert>/g) ?? [];
  if (blocks.length === 0) throw new Error(`${source}: no <svrl:failed-assert> found`);
  const seen = new Map<string, Extracted>();
  for (const b of blocks) {
    const id = b.match(/<xsl:attribute name="id">([^<]+)<\/xsl:attribute>/)?.[1]?.trim();
    const flag = b.match(/<xsl:attribute name="flag">([^<]+)<\/xsl:attribute>/)?.[1]?.trim();
    const raw = b.match(/<svrl:text>([\s\S]*?)<\/svrl:text>/)?.[1];
    if (!id || raw === undefined) throw new Error(`${source}: failed-assert without id or text`);
    if (flag !== "fatal" && flag !== "warning") throw new Error(`${source}: ${id} has flag ${flag}`);
    // The message starts with "[ID]-"; keep only the rule text.
    // Drop the XSLT markup inside <svrl:text>, then decode entities. Literal "<" in a rule's text
    // (e.g. "less than") arrives as &lt; and stays as text: the result is plain data, and every
    // consumer (GitHub issue titles/bodies) escapes it.
    const text = decode(stripTags(raw))
      .replace(/^\s*\[[^\]]+\]\s*-?\s*/, "")
      .replace(/\s+/g, " ")
      .trim();
    if (!text) throw new Error(`${source}: ${id} has an empty rule text`);
    const prev = seen.get(id);
    if (prev && prev.severity !== flag) throw new Error(`${source}: ${id} has two severities`);
    if (!prev) seen.set(id, { id, severity: flag, text });
  }
  return [...seen.values()];
}

/** Rule IDs present in both layers would make `layer` ambiguous: refuse rather than guess. */
export function buildRules(
  cen: Extracted[],
  peppol: Extracted[],
  covered: Set<string>,
  appOnly: Set<string> = new Set(),
): Rule[] {
  const cenIds = new Set(cen.map((r) => r.id));
  const both = peppol.filter((r) => cenIds.has(r.id)).map((r) => r.id);
  if (both.length) throw new Error(`rule IDs in both XSLTs: ${both.join(", ")}`);
  const tag = (layer: Layer) => (r: Extracted) => ({
    id: r.id,
    layer,
    severity: r.severity,
    covered: covered.has(r.id),
    appOnly: covered.has(r.id) && appOnly.has(r.id),
  });
  return [...cen.map(tag("EN16931")), ...peppol.map(tag("PEPPOL"))].sort((a, b) =>
    a.id < b.id ? -1 : a.id > b.id ? 1 : 0,
  );
}

function bar(y: number, label: string, covered: number, total: number, appOnly: number): string {
  const W = 400;
  const w = total ? Math.max(covered ? 2 : 0, (W * covered) / total) : 0;
  const pct = total ? ((100 * covered) / total).toFixed(1) : "0.0";
  return [
    `  <text x="16" y="${y - 8}" font-size="14">${label}: ${covered} of ${total} rules covered (${pct}%)${appOnly ? `, ${appOnly} app-only` : ""}</text>`,
    `  <rect x="16" y="${y}" width="${W}" height="16" rx="3" fill="#e5e7eb"/>`,
    `  <rect x="16" y="${y}" width="${w.toFixed(1)}" height="16" rx="3" fill="#0b5cad"/>`,
  ].join("\n");
}

export function renderSvg(rules: Rule[]): string {
  const stat = (l: Layer) => {
    const r = rules.filter((x) => x.layer === l);
    return [r.filter((x) => x.covered).length, r.length, r.filter((x) => x.appOnly).length] as const;
  };
  const [ec, et, ea] = stat("EN16931");
  const [pc, pt, pa] = stat("PEPPOL");
  const title = `Business rule coverage: EN 16931 ${ec}/${et}, Peppol ${pc}/${pt}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="432" height="128" viewBox="0 0 432 128" role="img" aria-labelledby="t" font-family="system-ui, sans-serif">
  <title id="t">${title}</title>
  <rect width="432" height="128" fill="#ffffff"/>
${bar(40, "EN 16931 (CEN)", ec, et, ea)}
${bar(96, "Peppol BIS 3.0", pc, pt, pa)}
</svg>
`;
}

function main() {
  const lock = JSON.parse(readFileSync(path.join(ART, "artifacts.lock.json"), "utf8")) as {
    xslt: { cen: string; peppol: string };
  };
  const read = (rel: string) => {
    const p = path.join(ART, rel);
    if (!existsSync(p)) throw new Error(`${p} missing: run \`pnpm artifacts\` first`);
    return readFileSync(p, "utf8");
  };
  const cenSrc = read(lock.xslt.cen);
  const peppolSrc = read(lock.xslt.peppol);
  const sha = (s: string) => createHash("sha256").update(s).digest("hex");

  const fixtureDirs = existsSync(FIXTURES) ? readdirSync(FIXTURES) : [];
  const covered = new Set(fixtureDirs.filter((d) => existsSync(path.join(FIXTURES, d, "scenario.json"))));
  const appOnly = new Set(
    [...covered].filter((d) => {
      const sc = JSON.parse(readFileSync(path.join(FIXTURES, d, "scenario.json"), "utf8")) as {
        files?: Record<string, { appOnly?: string }>;
      };
      return Object.values(sc.files ?? {}).some((f) => f.appOnly);
    }),
  );
  const rules = buildRules(
    extractRules(cenSrc, lock.xslt.cen),
    extractRules(peppolSrc, lock.xslt.peppol),
    covered,
    appOnly,
  );
  const known = new Set(rules.map((r) => r.id));
  for (const d of fixtureDirs)
    if (!known.has(d)) console.warn(`warning: fixtures/rules/${d} matches no official rule ID`);

  const out = {
    generatedFrom: {
      cen: { path: lock.xslt.cen, sha256: sha(cenSrc) },
      peppol: { path: lock.xslt.peppol, sha256: sha(peppolSrc) },
    },
    total: rules.length,
    covered: rules.filter((r) => r.covered).length,
    appOnly: rules.filter((r) => r.appOnly).length,
    rules,
  };
  writeFileSync(path.join(ROOT, "coverage.json"), JSON.stringify(out, null, 2) + "\n");
  writeFileSync(path.join(ROOT, "docs", "factory", "coverage.svg"), renderSvg(rules));

  for (const layer of ["EN16931", "PEPPOL"] as const) {
    const r = rules.filter((x) => x.layer === layer);
    console.log(
      `${layer}: ${r.filter((x) => x.covered).length}/${r.length} covered (${r.filter((x) => x.appOnly).length} app-only)`,
    );
  }
  console.log(`total: ${out.covered}/${out.total} covered -> coverage.json, docs/factory/coverage.svg`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) main();
