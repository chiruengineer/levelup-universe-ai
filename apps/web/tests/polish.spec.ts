import { expect, test } from "@playwright/test";

test("product name and tool navigation work with reduced motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page).toHaveTitle(/LevelUp Universe •/);
  await expect(page.locator("header .logo")).toHaveText(/LevelUp Universe/);
  const manifest = await (
    await page.request.get("/manifest.webmanifest")
  ).json();
  expect(manifest.name).toBe("LevelUp Universe");
  await page.getByRole("link", { name: "Health Check", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Dashboard Health Check" }),
  ).toBeVisible();
  await expect(
    page
      .getByRole("navigation", { name: "Main navigation" })
      .getByRole("link", { name: "Explore" }),
  ).toHaveAttribute("aria-current", "page");
  expect(
    await page.locator("main").evaluate((el) => el.getAnimations().length),
  ).toBe(0);
  await page.goBack();
  await expect(
    page.getByRole("link", { name: "Play SQL campaign" }),
  ).toBeVisible();
});
