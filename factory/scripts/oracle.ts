/**
 * Validator agreement check (layer 1 vs layer 2).
 *
 * Layer 1: the in-app SaxonJS engine (src/validate/engine.ts).
 * Layer 2: the official KoSIT validator (Java) with the KoSIT Peppol BIS 3.0.21 configuration,
 *          i.e. XML Schema + the same CEN and Peppol Schematron XSLTs.
 *
 * For every document it compares the set of error-level business rule IDs. Any disagreement, or
 * any fixture whose expectation (scenario.json) is not met by the oracle, fails the run.
 *
 * App-only files: a rule the KoSIT oracle can never see fail (it guards the scenario match, like
 * BR-01, or a field the XML Schema already requires) cannot fail "in both layers". Such an invalid
 * file may set `"appOnly": "<reason>"` in scenario.json. It then passes only when the oracle really
 * skipped it AND the in-app layer reports every `mustFail` rule. The valid file still needs both.
 *
 * Usage: pnpm oracle [--json out.json]   (needs Java 17+ and `pnpm artifacts --oracle`)
 */
import { execFileSync } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";
import SaxonJS from "saxon-js";
import { validateUbl } from "../../src/validate/engine";

const ROOT = path.resolve(__dirname, "../..");
const ART = path.join(ROOT, "artifacts");
const REP_NS = "http://www.xoev.de/de/validator/varl/1";

type Doc = {
  id: string;
  file: string;
  expectErrors?: string[];
  expectNotErrors?: string[];
  appOnly?: string;
};

/** Problems with an app-only file (see the header), or [] when it holds. */
export function appOnlyNotes(
  expectErrors: string[],
  oracleJudged: boolean,
  appErrors: string[] | null,
  reported = true,
): string[] {
  if (expectErrors.length === 0) return ["appOnly is only allowed on an invalid file"];
  // A missing report is a broken oracle run, not proof that KoSIT skipped the file.
  if (!reported) return ["no KoSIT report for this file"];
  if (oracleJudged) return ["appOnly not needed: the oracle can judge this file"];
  return expectErrors
    .filter((id) => !appErrors?.includes(id))
    .map((id) => `expected ${id} to fail in the app`);
}

function walk(dir: string, out: string[] = []): string[] {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    const p = path.join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (name.endsWith(".xml")) out.push(p);
  }
  return out;
}

function collect(): Doc[] {
  const docs: Doc[] = [];
  for (const file of walk(path.join(ROOT, "fixtures"))) {
    const scenarioPath = path.join(path.dirname(file), "scenario.json");
    const doc: Doc = { id: path.relative(ROOT, file), file };
    // Every fixture must state what it expects; an unlisted file is an error, never a free pass.
    if (!existsSync(scenarioPath)) throw new Error(`${doc.id}: missing ${path.relative(ROOT, scenarioPath)}`);
    {
      const scenario = JSON.parse(readFileSync(scenarioPath, "utf8")) as {
        rule: string;
        files?: Record<string, { valid: boolean; mustFail?: string[]; appOnly?: string }>;
      };
      const exp = scenario.files?.[path.basename(file)];
      if (!exp) throw new Error(`${doc.id}: not listed in ${path.relative(ROOT, scenarioPath)}`);
      doc.expectErrors = exp.valid ? [] : (exp.mustFail ?? [scenario.rule]);
      if (exp.valid) doc.expectNotErrors = [scenario.rule];
      if (exp.appOnly) doc.appOnly = exp.appOnly;
    }
    docs.push(doc);
  }
  // Official Peppol BIS examples (downloaded by `pnpm artifacts --oracle`, never committed).
  for (const file of walk(path.join(ART, "peppol-examples"))) {
    docs.push({ id: `official:${path.basename(file)}`, file, expectErrors: [] });
  }
  // Known failure in an official example: one cent off the total with VAT must fail BR-CO-15 in
  // both layers. Generated at run time from the downloaded example; never committed.
  const base = path.join(ART, "peppol-examples", "base-example.xml");
  if (existsSync(base)) {
    const src = readFileSync(base, "utf8");
    const mutated = src.replace(
      '<cbc:TaxInclusiveAmount currencyID="EUR">1656.25<',
      '<cbc:TaxInclusiveAmount currencyID="EUR">1656.26<',
    );
    if (mutated === src) throw new Error("base-example.xml changed: update the BR-CO-15 mutation");
    const file = path.join(ART, "oracle-mutations", "base-example-BR-CO-15.xml");
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, mutated);
    docs.push({
      id: "official:base-example.xml +1 cent TaxInclusiveAmount",
      file,
      expectErrors: ["BR-CO-15"],
    });
  }
  return docs;
}

function oracleRun(docs: Doc[]) {
  const tmp = mkdtempSync(path.join(os.tmpdir(), "iw-oracle-"));
  const inDir = path.join(tmp, "in");
  const outDir = path.join(tmp, "out");
  mkdirSync(inDir);
  mkdirSync(outDir);
  const names = docs.map((d, i) => {
    const name = `doc${String(i).padStart(4, "0")}.xml`;
    copyFileSync(d.file, path.join(inDir, name));
    return name;
  });
  let runError = "";
  try {
    execFileSync(
      "java",
      [
        "-jar",
        path.join(ART, "kosit-validator.jar"),
        "-s",
        path.join(ART, "kosit-bis", "scenarios.xml"),
        "-r",
        path.join(ART, "kosit-bis"),
        "-o",
        outDir,
        ...names.map((n) => path.join(inDir, n)),
      ],
      { stdio: "pipe" },
    );
  } catch (err) {
    // KoSIT exits with N > 0 when N documents are rejected; the reports are still written.
    // Anything else (java or jar missing, bad arguments, configuration error) leaves no reports.
    const e = err as { stderr?: Buffer; message: string };
    runError = `${e.message}\n${e.stderr?.toString() ?? ""}`;
  }
  const reports = names.map((n) => path.join(outDir, n.replace(/\.xml$/, "-report.xml")));
  if (!reports.some((r) => existsSync(r))) {
    console.error(`KoSIT validator produced no reports. ${runError}`);
    process.exit(1);
  }
  return names.map((n) => {
    const report = path.join(outDir, n.replace(/\.xml$/, "-report.xml"));
    if (!existsSync(report))
      return { errors: null as string[] | null, xsdValid: false, scenario: false, reported: false };
    const xml = readFileSync(report, "utf8");
    const opts = { namespaceContext: { rep: REP_NS }, params: { report: xml } };
    const errors = SaxonJS.XPath.evaluate(
      "distinct-values(parse-xml($report)//rep:message[@level='error'][@code]/string(@code))",
      null,
      { ...opts, resultForm: "array" },
    ) as string[];
    const xsd = SaxonJS.XPath.evaluate(
      "string((parse-xml($report)//rep:validationStepResult[@id='val-xsd']/@valid)[1])",
      null,
      opts,
    ) as string;
    const scenario = SaxonJS.XPath.evaluate(
      "exists(parse-xml($report)//rep:scenarioMatched)",
      null,
      opts,
    ) as boolean;
    return { errors, xsdValid: xsd === "true", scenario, reported: true };
  });
}

async function main() {
  const docs = collect();
  // Never pass vacuously: the official examples must be present (pnpm artifacts --oracle).
  if (!docs.some((d) => d.id.startsWith("official:"))) {
    console.error("No official Peppol examples found. Run `pnpm artifacts --oracle` first.");
    process.exit(1);
  }
  const oracle = oracleRun(docs);
  const rows: object[] = [];
  let problems = 0;
  for (const [i, d] of docs.entries()) {
    const app = await validateUbl(readFileSync(d.file, "utf8"));
    const appErrors = app.ok
      ? [...new Set(app.failures.filter((f) => f.severity === "error").map((f) => f.id))].sort()
      : null;
    const o = oracle[i];
    const oracleErrors = o.errors ? [...o.errors].sort() : null;
    // KoSIT only runs Schematron when the Peppol BIS scenario matches and the XSD check passes.
    // Fixtures must therefore be Peppol BIS documents: one the oracle cannot judge is a problem,
    // because it proves nothing about agreement (AGENTS.md rule 4).
    const comparable = o.scenario && o.xsdValid;
    const agree = comparable && JSON.stringify(appErrors) === JSON.stringify(oracleErrors);
    const notes: string[] = [];
    if (d.appOnly) notes.push(...appOnlyNotes(d.expectErrors ?? [], comparable, appErrors, o.reported));
    else if (!o.scenario) notes.push("no Peppol BIS scenario matched (oracle skipped Schematron)");
    else if (!o.xsdValid) notes.push("XSD INVALID");
    else if (!app.ok) notes.push(`APP ERROR: ${app.error}`);
    else if (!agree) notes.push("LAYERS DISAGREE");
    if (d.expectErrors && !d.appOnly) {
      for (const id of d.expectErrors) if (!oracleErrors?.includes(id)) notes.push(`expected ${id} to fail`);
      if (d.expectErrors.length === 0 && (oracleErrors?.length ?? 1) > 0) notes.push("expected valid");
    }
    for (const id of d.expectNotErrors ?? [])
      if (oracleErrors?.includes(id)) notes.push(`${id} must not fail`);
    if (notes.length) problems++;
    rows.push({
      doc: d.id,
      agree,
      scenario: o.scenario,
      xsdValid: o.xsdValid,
      app: appErrors,
      oracle: oracleErrors,
      notes,
    });
    const mark = notes.length ? "FAIL" : "ok  ";
    console.log(
      `${mark} ${d.id}${d.appOnly ? " (app-only)" : ""}  app=[${appErrors?.join(",") ?? "error"}] oracle=[${oracleErrors?.join(",") ?? "no-report"}] xsd=${o.xsdValid ? "Y" : "N"} ${notes.join("; ")}`,
    );
  }
  const jsonFlag = process.argv.indexOf("--json");
  if (jsonFlag > 0) writeFileSync(process.argv[jsonFlag + 1], JSON.stringify(rows, null, 2));
  console.log(`\n${docs.length} documents, ${problems} problem(s)`);
  process.exit(problems ? 1 : 0);
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) void main();
