import { expect, test } from "@playwright/test";

test("Last Burn retries the same move after a network failure", async ({
  page,
}) => {
  const burns: number[] = [];
  await page.route("**/api/arcade", async (route) => {
    burns.push(route.request().postDataJSON().burn);
    if (burns.length === 1) await route.abort();
    else await route.continue();
  });
  await page.goto("/#gravity/arcade");
  await page.getByLabel(/Plan burn/).check();
  await page.getByLabel(/Burn time/).fill("9600");
  await page.getByRole("button", { name: "Fire brake" }).click();
  await expect(page.locator(".arcade").getByRole("alert")).toContainText(
    "Could not reach the game server",
  );
  await page.getByRole("button", { name: "Retry score" }).click();
  await expect(page.getByRole("status")).toContainText("Practice clear");
  expect(burns).toEqual([9600, 9600]);
});

test("Vault accepts decimal tiles and the clock advances between locks", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto("/#lens");
  await page.locator("textarea").fill("sales\n0.1\n0.2\n0.3\n0.4");
  await page.getByRole("button", { name: "Play Vault" }).click();
  await page.getByRole("button", { name: "Start breach" }).click();
  const heading = page.locator(".breach h3");
  const target = Math.round(
    Number((await heading.innerText()).split("→")[1]) * 10,
  );
  const tiles = page.locator(".nodes button");
  const values = (await tiles.allTextContents()).map((v) =>
    Math.round(Number(v) * 10),
  );
  const a = values.findIndex((v, i) =>
    values.some((other, j) => j !== i && v + other === target),
  );
  const b = values.findIndex((v, i) => i !== a && v + values[a] === target);
  expect(a).toBeGreaterThanOrEqual(0);
  expect(b).toBeGreaterThanOrEqual(0);
  await tiles.nth(b).click();
  await tiles.nth(a).click();
  await expect(heading).toContainText("Unlocked");
  await page.clock.fastForward(46000);
  await expect(heading).toHaveText("Lockdown");
  await page.getByRole("button", { name: "Start breach" }).click();
  await expect(heading).toContainText("Lock 1/3");
});

test("campaign recovers after a malformed input", async ({ page }) => {
  await page.goto("/#sql/1");
  const editor = page.getByLabel("SQL query");
  const run = page.getByRole("button", { name: "Run query" });
  await editor.fill("select , from stations");
  await run.click();
  await expect(page.getByRole("status")).toContainText(/syntax|query|SQL/i);
  await expect(run).toBeEnabled();
  await editor.fill("select name from stations");
  await run.click();
  await expect(page.getByRole("status")).toContainText("Practice clear");
});
