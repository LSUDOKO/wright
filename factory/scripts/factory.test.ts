import { describe, expect, it } from "vitest";
import { buildRules, extractRules, renderSvg, stripTags } from "./coverage";
import { appOnlyNotes } from "./oracle";
import { hasIssue, issueTitle, parseArgs } from "./rules-to-issues";

const assert = (id: string, flag: string, text: string) => `
  <svrl:failed-assert test="x">
    <xsl:attribute name="id">${id}</xsl:attribute>
    <xsl:attribute name="flag">${flag}</xsl:attribute>
    <svrl:text>[${id}]-${text}</svrl:text>
  </svrl:failed-assert>`;

describe("coverage", () => {
  it("strips nested or broken markup and keeps encoded text literal", () => {
    expect(stripTags("a<scr<x>ipt>b")).toBe("aipt>b");
    expect(stripTags('x <xsl:value-of select="y"/> z')).toBe("x  z");
    const [r] = extractRules(assert("BR-02", "fatal", "amount &lt; 0 <b>not</b> allowed"), "t");
    expect(r.text).toBe("amount < 0 not allowed");
  });

  it("extracts id, severity and the text without the [ID]- prefix", () => {
    const xslt = assert("BR-01", "fatal", "A &lt; B") + assert("BR-01", "fatal", "A &lt; B");
    expect(extractRules(xslt, "t")).toEqual([{ id: "BR-01", severity: "fatal", text: "A < B" }]);
  });

  it("fails loudly on an unreadable or empty XSLT", () => {
    expect(() => extractRules("<xsl:stylesheet/>", "t")).toThrow(/no <svrl:failed-assert>/);
    expect(() => extractRules(assert("BR-02", "info", "x"), "t")).toThrow(/flag info/);
    expect(() => extractRules(assert("BR-03", "fatal", " "), "t")).toThrow(/BR-03 has an empty rule text/);
  });

  it("marks coverage, tags layers and sorts by id", () => {
    const cen = extractRules(assert("BR-CO-15", "fatal", "a") + assert("BR-01", "fatal", "b"), "c");
    const peppol = extractRules(assert("PEPPOL-EN16931-R001", "warning", "c"), "p");
    const rules = buildRules(cen, peppol, new Set(["BR-CO-15"]));
    expect(rules.map((r) => [r.id, r.layer, r.covered])).toEqual([
      ["BR-01", "EN16931", false],
      ["BR-CO-15", "EN16931", true],
      ["PEPPOL-EN16931-R001", "PEPPOL", false],
    ]);
    expect(renderSvg(rules)).toContain("Business rule coverage: EN 16931 1/2, Peppol 0/1</title>");
    expect(() => buildRules(cen, cen, new Set())).toThrow(/both XSLTs/);
    const withAppOnly = buildRules(cen, peppol, new Set(["BR-CO-15"]), new Set(["BR-CO-15", "BR-01"]));
    expect(withAppOnly.filter((r) => r.appOnly).map((r) => r.id)).toEqual(["BR-CO-15"]); // uncovered never app-only
    expect(renderSvg(withAppOnly)).toContain("1 of 2 rules covered (50.0%), 1 app-only");
  });
});

describe("rules-to-issues", () => {
  it("is idempotent on the rule ID token, not on a prefix of another ID", () => {
    const titles = ["rule: BR-10 Something"];
    expect(hasIssue(titles, "BR-10")).toBe(true);
    expect(hasIssue(titles, "BR-1")).toBe(false);
  });

  it("keeps titles short", () => {
    expect(issueTitle("BR-01", "x".repeat(200))).toBe(`rule: BR-01 ${"x".repeat(77)}...`);
  });

  it("is a dry run with limit 10 unless told otherwise", () => {
    expect(parseArgs([])).toEqual({ apply: false, limit: 10 });
    expect(parseArgs(["--apply", "--limit", "3"])).toEqual({ apply: true, limit: 3 });
    expect(() => parseArgs(["--limit", "0"])).toThrow();
  });
});

describe("oracle app-only files", () => {
  it("holds only when the oracle skipped the file and the app reports every expected rule", () => {
    expect(appOnlyNotes(["BR-01"], false, ["BR-01", "PEPPOL-EN16931-R004"])).toEqual([]);
    expect(appOnlyNotes(["BR-01"], false, ["PEPPOL-EN16931-R004"])).toEqual([
      "expected BR-01 to fail in the app",
    ]);
    expect(appOnlyNotes(["BR-01"], false, null)).toEqual(["expected BR-01 to fail in the app"]);
  });

  it("is refused where the oracle can judge, and on valid files", () => {
    expect(appOnlyNotes(["BR-01"], true, ["BR-01"])).toEqual([
      "appOnly not needed: the oracle can judge this file",
    ]);
    expect(appOnlyNotes([], false, [])).toEqual(["appOnly is only allowed on an invalid file"]);
    expect(appOnlyNotes(["BR-01"], false, ["BR-01"], false)).toEqual(["no KoSIT report for this file"]);
  });
});
