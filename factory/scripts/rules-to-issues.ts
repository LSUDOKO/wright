/**
 * Turn uncovered business rules (coverage.json) into GitHub issues, one per rule.
 *
 * Dry run by default: prints what it would create. Only `--apply` calls `gh issue create`.
 * Idempotent: a rule is skipped when an issue titled "rule: <ID> ..." already exists (any state,
 * any label). Only `fatal` rules get tickets: `pnpm oracle` compares error-level results only, so
 * a `warning` rule's invalid fixture could never pass it. Warning rules stay in coverage.json.
 * Labels: `rule` and `needs-triage` only. A human triages and adds `ready-for-agent`; this script
 * never does.
 *
 * Usage: pnpm rules-to-issues [--apply] [--limit N]   (run `pnpm coverage` first)
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { extractRules, type Rule } from "./coverage";

const ROOT = path.resolve(__dirname, "../..");
const LABELS = ["rule", "needs-triage"];
const LIST_LIMIT = 1000;
if (LABELS.includes("ready-for-agent")) throw new Error("never add ready-for-agent");

export function parseArgs(argv: string[]): { apply: boolean; limit: number } {
  const i = argv.indexOf("--limit");
  const limit = i >= 0 ? Number(argv[i + 1]) : 10;
  if (!Number.isInteger(limit) || limit < 1) throw new Error(`--limit needs a positive integer`);
  return { apply: argv.includes("--apply"), limit };
}

export function issueTitle(id: string, text: string): string {
  const short = text.length > 80 ? `${text.slice(0, 77).trimEnd()}...` : text;
  return `rule: ${id} ${short}`;
}

/** Matches on the ID token, so a reworded rule text in a new artifact version is no duplicate. */
export const hasIssue = (titles: string[], id: string) =>
  titles.some((t) => t === `rule: ${id}` || t.startsWith(`rule: ${id} `));

export function issueBody(rule: Rule, text: string, source: string): string {
  const id = rule.id;
  return `### Rule ID

${id}

### Official rule text

> ${text}

Layer: ${rule.layer === "EN16931" ? "CEN EN 16931" : "Peppol BIS Billing 3.0"}, severity \`${rule.severity}\`.
Source: \`${source}\` (KoSIT Peppol BIS 3.0.21 configuration, see \`artifacts/artifacts.lock.json\`).

### Acceptance criteria

- [ ] \`fixtures/rules/${id}/\` contains \`valid.xml\` + \`invalid.xml\` + \`scenario.json\`
- [ ] \`valid.xml\` passes both validation layers; \`invalid.xml\` fails ${id} in both validation layers (the in-app SaxonJS validator and the KoSIT oracle, \`pnpm oracle\`)
- [ ] \`pnpm oracle\` passes
- [ ] Generated invoices satisfy the rule (unit/property test), where the app can produce the case

### Notes / edge cases

Created by \`pnpm rules-to-issues\` from \`coverage.json\`. Synthetic data only (AGENTS.md rule 5).
`;
}

function gh(args: string[], input?: string): string {
  return execFileSync("gh", args, { encoding: "utf8", input, stdio: ["pipe", "pipe", "inherit"] });
}

function main() {
  const { apply, limit } = parseArgs(process.argv.slice(2));
  const coverage = JSON.parse(readFileSync(path.join(ROOT, "coverage.json"), "utf8")) as {
    rules: Rule[];
  };
  const lock = JSON.parse(readFileSync(path.join(ROOT, "artifacts", "artifacts.lock.json"), "utf8")) as {
    xslt: Record<"cen" | "peppol", string>;
  };
  const texts = new Map<string, { text: string; source: string }>();
  for (const rel of [lock.xslt.cen, lock.xslt.peppol]) {
    const src = readFileSync(path.join(ROOT, "artifacts", rel), "utf8");
    for (const r of extractRules(src, rel)) texts.set(r.id, { text: r.text, source: rel });
  }

  // Existing issue titles (all states, all labels). Fail closed under --apply if the list may be incomplete.
  let titles: string[] = [];
  try {
    titles = (
      JSON.parse(
        gh(["issue", "list", "--state", "all", "--limit", String(LIST_LIMIT), "--json", "title"]),
      ) as { title: string }[]
    ).map((i) => i.title);
    if (titles.length >= LIST_LIMIT) throw new Error(`${LIST_LIMIT}+ issues: list may be cut`);
  } catch (e) {
    if (apply) throw e;
    console.warn(`warning: cannot list existing issues (${(e as Error).message}); dry run goes on`);
  }

  const open = coverage.rules.filter((r) => !r.covered);
  // pnpm oracle checks expected failures against error-level results only (factory/scripts/oracle.ts).
  const uncovered = open.filter((r) => r.severity === "fatal");
  const warnings = open.length - uncovered.length;
  if (warnings)
    console.log(
      `skipping ${warnings} uncovered warning-level rules: pnpm oracle checks error-level rules only`,
    );
  const todo = uncovered.filter((r) => !hasIssue(titles, r.id));
  console.log(
    `${apply ? "APPLY" : "DRY RUN"}: ${uncovered.length} uncovered fatal rules, ` +
      `${uncovered.length - todo.length} already have an issue, creating ${Math.min(limit, todo.length)} (--limit ${limit})`,
  );
  for (const rule of todo.slice(0, limit)) {
    const t = texts.get(rule.id);
    if (!t) throw new Error(`${rule.id}: not in the pinned XSLTs; run \`pnpm coverage\` again`);
    const title = issueTitle(rule.id, t.text);
    if (!apply) {
      console.log(`would create: ${title}  [labels: ${LABELS.join(", ")}]`);
      continue;
    }
    const args = ["issue", "create", "--title", title, "--body-file", "-"];
    for (const l of LABELS) args.push("--label", l);
    console.log(`created: ${gh(args, issueBody(rule, t.text, t.source)).trim()}`);
  }
  if (!apply) console.log("dry run: nothing created. Re-run with --apply to create the issues.");
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) main();
