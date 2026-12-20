import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";

test("compare reports and download a briefing on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/#health");
  await expect(
    page.getByRole("heading", { name: "Dashboard Health Check" }),
  ).toBeVisible();
  await page.getByLabel("Baseline report CSV").setInputFiles({
    name: "baseline.csv",
    mimeType: "text/csv",
    buffer: Buffer.from("region,revenue\nEast,40\nWest,60"),
  });
  await page.getByLabel("Current report CSV").setInputFiles({
    name: "current.csv",
    mimeType: "text/csv",
    buffer: Buffer.from("region,revenue\nEast,75\nWest,45"),
  });
  await page.getByRole("button", { name: "Compare reports" }).click();
  await expect(page.locator(".healthNumber")).toHaveText("+20");
  await expect(page.locator(".healthDriver").first()).toContainText("+35");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download briefing" }).click();
  const saved = await download;
  expect(await readFile((await saved.path())!, "utf8")).toContain("East · +35");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    360,
  );
});

test("dashboard snapshot KPIs compare individually", async ({ page }) => {
  await page.goto("/#health");
  for (const [side, values] of [
    ["Baseline", "Revenue,100\nConversion (%),5"],
    ["Current", "Revenue,140\nConversion (%),6"],
  ]) {
    const details = page
      .locator(".healthInputs section")
      .filter({ has: page.getByRole("heading", { name: side + " report" }) });
    await details.locator("summary").click();
    await page
      .getByLabel(side + " report data")
      .fill("metric,value\n" + values);
  }
  await page.getByRole("button", { name: "Compare reports" }).click();
  await expect(page.locator(".healthNumber")).toHaveText("+40");
  await page
    .locator(".healthSummary select")
    .first()
    .selectOption("conversion (%)");
  await expect(page.locator(".healthNumber")).toHaveText("+1");
});
