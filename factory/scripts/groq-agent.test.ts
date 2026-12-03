import { describe, expect, it } from "vitest";
import { applyEdit, fixtureNumber, ruleIdFromTitle, ruleTest } from "./groq-agent";

describe("groq-agent", () => {
  it("reads the rule ID only from a rules-to-issues title", () => {
    expect(ruleIdFromTitle("rule: BR-07 An Invoice shall contain the Buyer name (BT-44).")).toBe("BR-07");
    expect(ruleIdFromTitle("rule: BR-CO-15 Invoice total amount with VAT")).toBe("BR-CO-15");
    expect(() => ruleIdFromTitle("rule: br-07; rm -rf /")).toThrow();
    expect(() => ruleIdFromTitle("feat: something")).toThrow();
  });

  it("numbers the fixture after the rule, never as the template", () => {
    expect(fixtureNumber("BR-07")).toBe("NW-2026-0007");
    expect(fixtureNumber("BR-06")).toBe("NW-2026-9006");
  });

  it("removes exactly one existing element, nothing else", () => {
    const xml = "<a><b>x</b><c>y</c><c>y</c></a>";
    expect(applyEdit(xml, "<b>x</b>")).toBe("<a><c>y</c><c>y</c></a>");
    expect(() => applyEdit(xml, "<c>y</c>")).toThrow(/2 times/);
    expect(() => applyEdit(xml, "<d/>")).toThrow(/0 times/);
    expect(() => applyEdit(xml, "x")).toThrow(/XML element/);
  });

  it("finds the rule's official test in the Schematron XSLT", () => {
    const xslt =
      '<svrl:failed-assert test="normalize-space(cbc:X) != &apos;&apos;"><xsl:attribute name="id">BR-99</xsl:attribute>';
    expect(ruleTest(xslt, "BR-99")).toBe("normalize-space(cbc:X) != ''");
    expect(ruleTest(xslt, "BR-98")).toBeUndefined();
  });
});
