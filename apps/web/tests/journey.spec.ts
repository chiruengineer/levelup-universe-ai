import { test, expect } from "@playwright/test";
for (const width of [360, 390, 768, 1440]) {
  test("layout " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({
      path: "test-results/home" + width + ".png",
      fullPage: true,
    });
    const orbit = page.getByRole("button", { name: /Change orbit/ });
    await orbit.click();
    await expect(orbit).toContainText("1.66× period");
    await page.getByText("Try a Simulation").click();
    await page.getByText("Drop", { exact: true }).click();
    await expect(page.getByText("2.02 s")).toBeVisible();
    await page.getByLabel("World ·").selectOption("Moon");
    await expect(page.getByText("0.00 s")).toBeVisible();
    await page.screenshot({
      path: "test-results/lab" + width + ".png",
      fullPage: true,
    });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
  });
}
test("learning journey", async ({ page, browser }) => {
  const email = "qa" + Date.now() + "@example.org";
  await page.goto("/?private=remove-me#profile");
  await page.getByLabel("Email").fill(email);
  const pw = page.getByLabel(/Password/);
  await pw.fill("short");
  await page.getByText("Register", { exact: true }).click();
  expect(
    await pw.evaluate((el: HTMLInputElement) => el.validity.tooShort),
  ).toBeTruthy();
  await pw.fill("example-123456");
  await page.getByText("Register", { exact: true }).click();
  await page.getByLabel("Display name").fill("Sky");
  await page.getByText("Save profile").click();
  await page.getByText("Continue with Gravity Lab").click();
  await page.getByLabel("Flight time").fill("1");
  await page.getByText("Check answer").click();
  await expect(page.getByRole("status")).toContainText("Try");
  await page.getByLabel("Flight time").fill("2");
  await page.getByText("Check answer").click();
  await expect(page.getByRole("status")).toContainText("+50 XP");
  await page.reload();
  await expect(page.getByText("Mastered · 50 XP")).toBeVisible();
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.getByText("Share lab").click();
  await expect(page.getByText("Link copied")).toBeVisible();
  const url = await page.evaluate(() => navigator.clipboard.readText());
  expect(new URL(url).search).toBe("");
  expect(new URL(url).hash).toBe("#gravity");
  const guest = await browser.newPage();
  await guest.goto(url);
  await expect(guest.getByText(/Guest mode/)).toBeVisible();
  await guest.close();
  await page.getByRole("navigation").getByText("Skill Tree").click();
  await expect(page.getByText("Challenge cleared")).toBeVisible();
  await page.getByText("Business", { exact: false }).first().click();
  await page.getByText("Open lab").click();
  await page.getByLabel("Unit price").press("End");
  await page.getByLabel("Unit price").press("Home");
  for (let i = 1; i < 30; i++)
    await page.getByLabel("Unit price").press("ArrowRight");
  await page.getByLabel("Marketing ($)").press("End");
  await page.getByLabel("Enter your profit").fill("2100");
  await page.getByText("Check answer").click();
  await expect(page.getByRole("status")).toContainText("+50 XP");
  await page.getByText("Explore", { exact: true }).click();
  await page.getByText("SQL Playground", { exact: true }).click();
  await page.getByText("Quick tutorial", { exact: false }).click();
  await page.getByLabel("Mission").selectOption("3");
  await page
    .getByLabel("SQL query")
    .fill(
      "select name,sum(total) from customers join orders on id=customer_id group by name",
    );
  await page.getByText("Run query").click();
  await expect(page.getByRole("status")).toContainText("+50 XP");
  await expect(page.getByText("Lv. 2 · 150 XP")).toBeVisible();
  await page.getByText("Profile", { exact: true }).click();
  await page.getByText("Log out", { exact: true }).click();
  await page.getByText("Log in", { exact: true }).click();
  await page.getByLabel("Email").fill(email);
  await page.getByLabel(/Password/).fill("example-123456");
  await page.getByText("Sign in", { exact: true }).click();
  await expect(page.getByText("Explorer unlocked")).toBeVisible();
  await page.getByText("Profile", { exact: true }).click();
  await page.getByText("Delete account").click();
  await page.getByLabel("Current password").fill("wrong-password");
  await page.getByText("Permanently delete", { exact: true }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "Account unchanged",
  );
  await page.getByLabel("Current password").fill("example-123456");
  await page.getByText("Permanently delete", { exact: true }).click();
  await expect(page.getByText("Start Your Adventure")).toBeVisible();
});
test("guest SQL practice, error recovery and reset", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/#sql/tutorial");
  const sql = page.getByLabel("SQL query");
  const run = page.getByText("Run query");
  await sql.fill("select * from missing");
  await run.click();
  await expect(page.getByRole("status")).toContainText("Check SQL");
  await sql.fill("select * from customers");
  await run.click();
  await page.getByRole("button", { name: /Next mission/ }).click();
  await expect(page.getByLabel("Mission")).toHaveValue("1");
  await page.getByText("Reset", { exact: true }).click();
  await expect(page.getByLabel("Mission")).toHaveValue("0");
});
