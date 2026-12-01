import { readFileSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";

const dir = path.join(process.cwd(), "fixtures/rules/BR-CO-15");

test("validate page reports BR-CO-15 for the invalid fixture", async ({ page }) => {
  await page.goto("/validate");
  await page.getByLabel("UBL XML").fill(readFileSync(path.join(dir, "invalid.xml"), "utf8"));
  await page.getByRole("button", { name: "Check invoice" }).click();
  await expect(page.getByText("fails 1 business rule")).toBeVisible();
  await expect(page.getByText("BR-CO-15", { exact: true })).toBeVisible();
  await expect(page.getByText("Not legal or tax advice.").first()).toBeVisible();
  // Editing the XML clears the verdict, so it never describes a different document.
  await page.getByLabel("UBL XML").press("End");
  await page.getByLabel("UBL XML").pressSequentially(" ");
  await expect(page.getByText("fails 1 business rule")).toBeHidden();
});

test("validate page accepts the valid fixture", async ({ page }) => {
  await page.goto("/validate");
  await page.getByLabel("UBL XML").fill(readFileSync(path.join(dir, "valid.xml"), "utf8"));
  await page.getByRole("button", { name: "Check invoice" }).click();
  await expect(page.getByText("passes every business rule that ran")).toBeVisible();
});
