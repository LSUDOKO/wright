import { expect, test } from "@playwright/test";

test("the example invoice passes the official rules and downloads as XML and PDF", async ({ page }) => {
  await page.goto("/new");
  await expect(page.getByText("Amount due (EUR)")).toBeVisible();
  await expect(page.getByText("1052.70")).toBeVisible();
  await page.getByRole("button", { name: "Check with official rules" }).click();
  await expect(page.getByText("Passes every EN 16931 and Peppol BIS 3.0 business rule.")).toBeVisible();
  await expect(page.getByText("Not legal or tax advice.").first()).toBeVisible();

  const [xml] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Download XML" }).click(),
  ]);
  expect(xml.suggestedFilename()).toBe("invoice-NW-2026-0001.xml");
  const [pdf] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Download PDF" }).click(),
  ]);
  expect(pdf.suggestedFilename()).toBe("invoice-NW-2026-0001.pdf");
});

test("totals update as you type and the draft survives a reload", async ({ page }) => {
  await page.goto("/new");
  await page.getByLabel("Quantity").first().fill("20");
  // 20 x 75.00 + 120.00 = 1620.00 net; VAT 21 % = 340.20; due 1960.20
  await expect(page.getByText("1960.20")).toBeVisible();
  await page.reload();
  await expect(page.getByText("1960.20")).toBeVisible();
  await page.getByRole("button", { name: "Start again from the example" }).click();
  await expect(page.getByText("1052.70")).toBeVisible();
});

test("an exempt line without a reason blocks download and names the rule", async ({ page }) => {
  await page.goto("/new");
  await page.getByRole("combobox", { name: /^VAT/ }).first().selectOption("E");
  await expect(page.getByText("Exemption reason is required (BR-E-10).").first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Download XML" })).toBeDisabled();
  await page.getByLabel("VAT exemption reason").fill("Exempt under a synthetic test article");
  await expect(page.getByRole("button", { name: "Download XML" })).toBeEnabled();
});
