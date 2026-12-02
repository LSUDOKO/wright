import { readFileSync } from "node:fs";
import path from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// WCAG 2.1 A/AA checks on every page, in the state a first-time visitor sees.
for (const route of ["/", "/new", "/validate"]) {
  test(`no WCAG A/AA violations on ${route}`, async ({ page }) => {
    const res = await page.goto(route);
    expect(res?.ok()).toBe(true); // never scan an error page
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual(
      [],
    );
  });
}

test("no WCAG A/AA violations with a failing verdict on /validate", async ({ page }) => {
  const xml = readFileSync(path.join(process.cwd(), "fixtures/rules/BR-CO-15/invalid.xml"), "utf8");
  await page.goto("/validate");
  await page.getByLabel("UBL XML").fill(xml);
  await page.getByRole("button", { name: "Check invoice" }).click();
  await expect(page.getByText("fails 1 business rule")).toBeVisible();
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
});
