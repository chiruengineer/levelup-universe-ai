import { test, expect } from "@playwright/test";
test("SQL clear, distinct bonus, resume and advanced levels", async ({
  page,
}) => {
  await page.goto("/#profile");
  await page.getByLabel("Email").fill("pilot" + Date.now() + "@example.org");
  await page.getByLabel(/Password/).fill("qa-passphrase-000");
  await page.getByText("Register", { exact: true }).click();
  await page.getByLabel("Display name").fill("Pilot");
  await page.getByText("Save profile").click();
  await page.getByText("Start mission 001").click();
  const editor = page.getByLabel("SQL query");
  const run = page.getByText("Run query");
  await editor.fill("select zone from stations");
  await run.click();
  await expect(page.getByRole("status")).toContainText("missing rows");
  await editor.fill("select name from stations");
  await run.click();
  await expect(page.getByRole("status")).toContainText("+20 XP");
  await run.click();
  await expect(page.getByRole("status")).toContainText("Already credited");
  await editor.fill("with x as (select name from stations) select name from x");
  await run.click();
  await expect(page.getByRole("status")).toContainText("+5 XP");
  await page.getByText("Next mission").click();
  await expect(page.getByText("Full manifest")).toBeVisible();
  await page.reload();
  await expect(page.getByText("1 / 1,000 saved")).toBeVisible();
  await page.getByLabel("Choose tier").selectOption("9");
  await page.getByLabel("Mission range").selectOption("99");
  await page.getByLabel("Mission 1000", { exact: true }).click();
  await expect(page.getByText("Command transfer")).toBeVisible();
  await page.getByText("Profile", { exact: true }).click();
  await page.getByText("Delete account").click();
  await page.getByLabel("Current password").fill("qa-passphrase-000");
  await page.getByText("Permanently delete").click();
  await expect(page.getByText("Start Your Adventure")).toBeVisible();
});
test("landing and five-day market", async ({ page }) => {
  await page.goto("/#gravity/arcade");
  await page.getByText("Start descent").click();
  await page.getByText("Fire brake").click();
  await expect(page.getByRole("status")).toContainText("altitude");
  await page.getByText("Restart stage").click();
  await page.getByLabel(/Plan burn/).check();
  await page.getByLabel(/Burn time/).fill("9600");
  await page.getByText("Fire brake").click();
  await expect(page.getByRole("status")).toContainText("Practice clear");
  await page.getByText("Next stage").click();
  await expect(page.getByText(/Mars ·/)).toBeVisible();
  await page.goto("/#business/arcade");
  for (const [i, [price, stock]] of [
    [23, 42],
    [26, 52],
    [23, 39],
    [26, 49],
    [22, 39],
  ].entries()) {
    await page.getByLabel(/Order units/).fill(String(stock));
    await page.getByLabel(/Sale price/).fill(String(price));
    await page.getByLabel(/Ad spend/).fill("100");
    await page.getByText("Close day " + (i + 1)).click();
    if (i < 4)
      await expect(page.getByText("Close day " + (i + 2))).toBeVisible();
  }
  await expect(page.getByText("$3381 final cash")).toBeVisible();
  await expect(page.getByRole("status")).toContainText("Practice clear");
});

test("mobile guest builds SQL with tokens and keeps practice clears in the tab", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 790 });
  await page.goto("/#sql/1");
  for (const word of ["SELECT", "name", "FROM", "stations"])
    await page.getByRole("button", { name: word, exact: true }).first().click();
  await page.getByRole("button", { name: "Run query" }).click();
  await expect(page.getByRole("status")).toContainText("Practice clear");
  await page.getByText("Next mission").click();
  await expect(page.getByText(/Practice · 1 clears/)).toBeVisible();
  await page.getByLabel("Choose tier").selectOption("5");
  await expect(page.getByText("Link the network")).toBeVisible();
  await page
    .getByLabel("SQL query")
    .fill(
      "select shipments.id,name from shipments join stations on site_id=stations.id",
    );
  await page.getByRole("button", { name: "Run query" }).click();
  await expect(page.getByRole("status")).toContainText("Join");
});
