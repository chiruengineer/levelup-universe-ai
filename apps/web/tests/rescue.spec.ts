import { test, expect } from "@playwright/test";
import { generate, simulate, decode, dayNumber } from "../app/trajectory";
test("all sectors and a year of daily flights have a replayable full rescue", () => {
  const today = dayNumber();
  for (let i = 0; i < 377; i++) {
    const seed = i < 12 ? i + 1 : today + i - 12;
    const { solution, field } = generate(seed);
    const run = simulate(field, [solution]);
    expect(run.score).toBeGreaterThan(3000);
    expect(decode(solution.join(","), field)?.score).toBe(run.score);
  }
  const { field } = generate(1);
  for (const bad of ["0,500,30", "0,21,32;0,20,22", "0,21,32;500,20,30", "abc"])
    expect(decode(bad, field)).toBeNull();
});
test("mobile rescue, record, challenge replay and daily route", async ({
  page,
  browser,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#rescue/1");
  const launch = page.getByRole("button", { name: "Launch" });
  await expect(launch).toBeVisible();
  await expect(launch).toBeInViewport({ ratio: 1 });
  await page.screenshot({ path: "test-results/rescue-mobile.png" });
  await page.getByLabel(/Heading/).fill("21");
  await launch.click();
  await expect(page.getByText("Everyone’s home!")).toBeVisible({
    timeout: 10000,
  });
  await expect(page.getByText("Best 3886")).toBeVisible();
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.getByText("Challenge a friend").click();
  await expect(page.getByText("Replay link copied")).toBeVisible();
  const url = await page.evaluate(() => navigator.clipboard.readText());
  const guest = await browser.newPage();
  await guest.goto(url);
  await expect(guest.getByText(/Rival · 3886 pts/)).toBeVisible();
  await guest.close();
  await page.reload();
  await expect(page.getByText("Best 3886")).toBeVisible();
  await page.getByText("Daily", { exact: true }).click();
  await expect(page.getByText(/Daily rescue/)).toBeVisible();
});
test("drag aiming, midflight redirect and rewind", async ({ page }) => {
  await page.goto("/#rescue/3");
  const svg = page.locator("svg.space");
  const box = await svg.boundingBox();
  if (!box) throw Error("missing map");
  await page.mouse.move(box.x + 90, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.6);
  await page.mouse.up();
  await expect(page.getByLabel(/Heading/)).not.toHaveValue("0");
  await page.getByText("Launch", { exact: true }).click();
  await page.waitForTimeout(400);
  await page.getByText("Pause", { exact: true }).click();
  await page.getByLabel("Rewind").fill("5");
  await page.getByText("Redirect", { exact: true }).click();
  await expect(page.getByText("1 burn")).toBeVisible();
  await page.getByLabel("Reset flight").click();
  await expect(page.getByText("3 burns")).toBeVisible();
});
