/**
 * The Wrightshop's Groq agent for `rule` tickets: the fallback the `agent` workflow runs when no
 * Claude credential is set but GROQ_API_KEY is.
 *
 * The model decides one thing: which single element to remove from a known-valid invoice so that
 * it breaks the ticket's rule. It never writes files or runs commands; this script applies the edit
 * to a fixed template, writes only under fixtures/rules/<ID>/, and lets the official validator
 * judge (`pnpm oracle`, both layers). On failure the oracle output goes back to the model, at most
 * MAX_TRIES times. Then: branch, commit, push, one PR that closes the issue (AGENTS.md).
 *
 * Usage: node --import tsx factory/scripts/groq-agent.ts <issue-number> [--dry-run]
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(__dirname, "../..");
const TEMPLATE = "BR-06"; // builder output for a plain invoice: buildUbl(sellerNameInvoice())
const TEMPLATE_NUMBER = "NW-2026-0006";
const MAX_TRIES = 2;
const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

/** Rule ID from an issue title made by rules-to-issues ("rule: BR-07 An Invoice shall ..."). */
export function ruleIdFromTitle(title: string): string {
  const m = /^rule: ([A-Z][A-Z0-9]*(?:-[A-Z0-9]+){1,3})(?: |$)/.exec(title);
  if (!m) throw new Error(`not a rule ticket title: ${title}`);
  return m[1];
}

/** Invoice number for the new fixture: BR-07 -> NW-2026-0007, never the template's own. */
export function fixtureNumber(id: string): string {
  const n = Number(/(\d+)$/.exec(id)?.[1] ?? NaN);
  if (!Number.isInteger(n) || n < 1 || n > 9999) throw new Error(`no number in rule id ${id}`);
  const num = `NW-2026-${String(n).padStart(4, "0")}`;
  return num === TEMPLATE_NUMBER ? "NW-2026-9006" : num;
}

/**
 * Deleting one element can only break a rule that asks for something to be present. Rules that
 * compare values (BR-CO-10: sum of line amounts, ...) need a numeric edit, which this agent does
 * not make: those tickets go to Claude Code or a human.
 */
export function deletionCanBreak(test: string | undefined): boolean {
  return (
    !!test &&
    /^\(?\s*(normalize-space\(|exists\(|\(?cac:|cbc:)/.test(test) &&
    !/[+*]|sum\(|round\(|xs:decimal/.test(test)
  );
}

/** The model's edit: `remove` must occur exactly once in the valid invoice. */
export function applyEdit(valid: string, remove: string): string {
  if (!remove || !remove.startsWith("<")) throw new Error("the edit must be an XML element");
  const parts = valid.split(remove);
  if (parts.length !== 2) throw new Error(`the element occurs ${parts.length - 1} times, not once`);
  return parts.join("");
}

type Edit = { remove: string; note: string };

async function askGroq(key: string, model: string, prompt: string): Promise<Edit> {
  const res = await fetch(GROQ_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      ...(model.startsWith("openai/gpt-oss") ? { reasoning_effort: "medium" } : {}),
      response_format: { type: "json_object" },
      temperature: 0,
      messages: [{ role: "user", content: prompt }],
    }),
  });
  // Groq's error text names the problem and never contains the key.
  if (!res.ok) throw new Error(`groq ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const body = (await res.json()) as { choices: { message: { content: string } }[] };
  const out = JSON.parse(body.choices[0].message.content) as Partial<Edit>;
  if (typeof out.remove !== "string" || typeof out.note !== "string") {
    throw new Error("the model did not return {remove, note}");
  }
  return { remove: out.remove, note: out.note };
}

const sh = (cmd: string, args: string[], input?: string) =>
  execFileSync(cmd, args, { cwd: ROOT, encoding: "utf8", input, stdio: ["pipe", "pipe", "pipe"] });

/** Runs a factory script with this Node (no pnpm wrapper, so it also works in a worktree). */
const tsx = (name: string) => sh(process.execPath, ["--import", "tsx", `factory/scripts/${name}.ts`]);

/** Runs the oracle; returns [passed, the lines about this rule plus the summary]. */
function oracle(id: string): [boolean, string] {
  let out: string;
  let ok = true;
  try {
    out = tsx("oracle");
  } catch (e) {
    ok = false;
    out = String((e as { stdout?: string }).stdout ?? "") + String((e as { stderr?: string }).stderr ?? "");
  }
  const lines = out.split("\n").filter((l) => l.includes(id) || /documents?, \d+ problem/.test(l));
  // No line about this rule means the oracle stopped early: hand back its last words instead.
  return [ok, (lines.length ? lines.join("\n") : out.trim()).slice(-2000)];
}

/** The rule's official test, read from the validation artifacts the oracle runs (`pnpm artifacts`). */
export function ruleTest(xslt: string, id: string): string | undefined {
  const at = xslt.indexOf(`<xsl:attribute name="id">${id}</xsl:attribute>`);
  if (at < 0) return undefined;
  const tests = [...xslt.slice(Math.max(0, at - 1500), at).matchAll(/failed-assert test="([^"]+)"/g)];
  return tests
    .at(-1)?.[1]
    .replace(/&apos;/g, "'")
    .replace(/&gt;/g, ">")
    .replace(/&lt;/g, "<");
}

function findRuleTest(id: string): string | undefined {
  const dir = path.join(ROOT, "artifacts/kosit-bis/resources/peppol/billing-bis/3.0.21");
  for (const f of ["CEN-EN16931-UBL.xslt", "PEPPOL-EN16931-UBL.xslt"]) {
    const p = path.join(dir, f);
    const test = existsSync(p) ? ruleTest(readFileSync(p, "utf8"), id) : undefined;
    if (test) return test;
  }
  return undefined;
}

async function main() {
  const issue = process.argv[2];
  const dryRun = process.argv.includes("--dry-run");
  if (!/^\d+$/.test(issue ?? "")) throw new Error("usage: groq-agent.ts <issue-number> [--dry-run]");
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new Error("GROQ_API_KEY is not set");
  const model = process.env.GROQ_MODEL || "openai/gpt-oss-120b";

  const t = JSON.parse(sh("gh", ["issue", "view", issue, "--json", "title,body,labels"])) as {
    title: string;
    body: string;
    labels: { name: string }[];
  };
  if (!t.labels.some((l) => l.name === "rule")) throw new Error(`#${issue} has no rule label`);
  const id = ruleIdFromTitle(t.title);
  const ruleText = /> (.+)/.exec(t.body)?.[1]?.trim() ?? t.title.replace(/^rule: \S+ /, "");
  const dir = path.join(ROOT, "fixtures/rules", id);
  if (existsSync(dir)) throw new Error(`fixtures/rules/${id} already exists`);

  const num = fixtureNumber(id);
  const valid = readFileSync(path.join(ROOT, "fixtures/rules", TEMPLATE, "valid.xml"), "utf8")
    .split(TEMPLATE_NUMBER)
    .join(num);

  const test = findRuleTest(id);
  if (!deletionCanBreak(test)) {
    const why = `${id} is out of scope for the Groq agent: its official test (${test ?? "not found"}) is not a presence check, so deleting one element cannot make a fixture that breaks only this rule. It needs Claude Code or a human.`;
    if (!dryRun) sh("gh", ["issue", "comment", issue, "--body-file", "-"], why);
    throw new Error(why);
  }
  let prompt = [
    `You are the Wrightshop coding agent. Ticket #${issue}: business rule ${id}: "${ruleText}"`,
    test ? `The official validator checks it with this XPath, evaluated on the Invoice: ${test}` : "",
    "Below is a UBL 2.1 invoice that passes every EN 16931 and Peppol BIS 3.0 rule.",
    `Pick the ONE element to delete so that the invoice breaks ${id} and, if possible, nothing else.`,
    "Copy that element exactly as it appears, from its opening tag to its closing tag; it must",
    "occur exactly once in the invoice. Answer only with JSON:",
    '{"remove": "<the exact element>", "note": "one sentence: which business term (BT-n) it carries and why removing it breaks the rule"}',
    "",
    valid,
  ].join("\n");

  for (let attempt = 1; attempt <= MAX_TRIES; attempt++) {
    console.log(`attempt ${attempt}/${MAX_TRIES}: asking ${model}`);
    const edit = await askGroq(key, model, prompt);
    console.log(`model removes: ${edit.remove}`);
    let invalid: string;
    try {
      invalid = applyEdit(valid, edit.remove);
    } catch (e) {
      prompt += `\n\nYour last answer could not be applied: ${(e as Error).message}. Try again.`;
      continue;
    }
    mkdirSync(dir, { recursive: true });
    writeFileSync(path.join(dir, "valid.xml"), valid);
    writeFileSync(path.join(dir, "invalid.xml"), invalid);
    const scenario = {
      rule: id,
      ruleText,
      source:
        "CEN EN 16931 UBL validation artifacts, as bundled in the KoSIT Peppol BIS 3.0.21 configuration",
      note: `Synthetic data, written by the Groq agent (${model}) for #${issue}. valid.xml is fixtures/rules/${TEMPLATE}/valid.xml with the invoice number ${num}. invalid.xml is valid.xml without ${edit.remove}. ${edit.note}`,
      files: {
        "valid.xml": { valid: true },
        "invalid.xml": { valid: false, mustFail: [id] },
      },
    };
    writeFileSync(path.join(dir, "scenario.json"), `${JSON.stringify(scenario, null, 2)}\n`);

    const [ok, report] = oracle(id);
    console.log(report);
    if (ok) return finish(issue, id, ruleText, model, attempt, report, dryRun);
    rmSync(dir, { recursive: true, force: true });
    prompt += `\n\nYou removed ${edit.remove}. The official validator rejected the result:\n${report}\nPick a different element.`;
  }
  throw new Error(`no passing fixture after ${MAX_TRIES} attempts`);
}

function finish(
  issue: string,
  id: string,
  ruleText: string,
  model: string,
  attempts: number,
  report: string,
  dryRun: boolean,
) {
  tsx("coverage");
  sh(path.join(ROOT, "node_modules/.bin/prettier"), ["--write", `fixtures/rules/${id}/scenario.json`]);
  if (dryRun) return console.log("dry run: fixtures written, nothing committed");
  const branch = `rule/${id.toLowerCase()}-fixtures`;
  sh("git", ["checkout", "-b", branch]);
  sh("git", ["add", `fixtures/rules/${id}`, "coverage.json", "docs/factory/coverage.svg"]);
  sh("git", ["commit", "-m", `test(rules): add ${id} fixtures (#${issue})`]);
  sh("git", ["push", "-u", "origin", branch]);
  const body = [
    `Closes #${issue}`,
    "",
    `## Rule\n\n${id}: "${ruleText}"`,
    "",
    "## What changed\n",
    `- \`fixtures/rules/${id}/\`: valid.xml, invalid.xml, scenario.json; coverage.json updated.`,
    "",
    `## Evidence (\`pnpm oracle\`, run by the agent, ${attempts} attempt(s))\n`,
    "```text",
    report,
    "```",
    "",
    "Not legal or tax advice.",
    "",
    "## AI-written / human-decided",
    "",
    `Written by the Wrightshop Groq agent (\`${model}\`, factory/scripts/groq-agent.ts), started by the \`ready-for-agent\` label. The model chose the element to remove; the script wrote the files and the official validator judged them. A human reviews and merges.`,
  ].join("\n");
  console.log(
    sh(
      "gh",
      [
        "pr",
        "create",
        "--base",
        "main",
        "--head",
        branch,
        "--title",
        `test(rules): ${id} fixtures`,
        "--body-file",
        "-",
      ],
      body,
    ),
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  main().catch((e) => {
    console.error(String((e as Error).message ?? e));
    process.exit(1);
  });
}
