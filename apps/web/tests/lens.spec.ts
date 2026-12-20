import { test, expect, type Page } from "@playwright/test";
import { cases } from "../app/breach";
import { parseSheet, advise } from "../app/lens-data";
const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });
test("CSV, projection, question, local SQLite, formula and invalid input", async ({
  page: p,
}) => {
  await p.goto("/#lens");
  await p.locator('input[accept*="csv"]').setInputFiles({
    name: "orders.csv",
    mimeType: "text/csv",
    buffer: Buffer.from("Store,Sales\nWest,12\nEast,13"),
  });
  await expect(p.getByText(/CSV loaded/)).toBeVisible();
  await button(p, "Project table").click();
  await button(p, "Switch to 2D").click();
  await button(p, "Filter sales by 12 at row 1").click();
  await expect(p.getByLabel(/SQLite/)).toHaveValue(
    "SELECT * FROM data WHERE sales = 12",
  );
  await p.getByLabel("Custom question").fill("total sales");
  await button(p, "+ Add to practice").click();
  await button(p, "Chat").click();
  await button(p, "Ask scanned question").click();
  await expect(p.locator("pre")).toContainText("=SUM(B2:B3)");
  await expect(p.locator("pre")).toContainText("SUM('data'[sales])");
  await button(p, "SQL").click();
  await button(p, "Run SQL").click();
  await expect(p.getByRole("cell", { name: "25" })).toBeVisible();
  await p.getByLabel(/SQLite/).fill("DELETE FROM data");
  await button(p, "Run SQL").click();
  await expect(p.getByText(/Use one SELECT/)).toBeVisible();
});
test("five analyst days", async ({ page: p }) => {
  await p.goto("/#lens/cases");
  for (let i = 0; i < 5; i++) {
    await p.getByLabel(/SQLite/).fill(cases[i][3]);
    await button(p, "Run SQL").click();
    await button(p, i === 4 ? "Finish briefing" : "Next day").click({
      timeout: 5000,
    });
  }
  await expect(button(p, "Project table")).toBeVisible();
});
test("capture printed rows with on-device OCR", async ({ page: p }) => {
  await p.setViewportSize({ width: 390, height: 844 });
  await p.addInitScript(() => {
    Object.defineProperty(navigator.mediaDevices, "getUserMedia", {
      value: async () => {
        const c = document.createElement("canvas");
        c.width = 1000;
        c.height = 360;
        const ctx = c.getContext("2d")!;
        function draw() {
          ctx.fillStyle = "white";
          ctx.fillRect(0, 0, c.width, c.height);
          ctx.fillStyle = "black";
          ctx.font = "52px monospace";
          ["City   Sales", "Pune   540", "Delhi  880"].forEach((s, i) =>
            ctx.fillText(s, 70, 80 + i * 90),
          );
        }
        draw();
        setInterval(draw, 250);
        return c.captureStream(5);
      },
    });
  });
  await p.goto("/#lens");
  await button(p, "Camera").click();
  await button(p, "Capture").click();
  await expect(p.getByRole("status")).toContainText("Read complete", {
    timeout: 16000,
  });
  await expect(p.locator("textarea")).toHaveValue(/Pune\s+540/i);
  await button(p, "Project table").click();
  await expect(p.getByRole("cell", { name: "540" })).toBeVisible();
  await button(p, "Stop camera").click();
  await expect(p.locator("video")).toBeHidden();
  for (const width of [360, 390, 768, 1440]) {
    await p.setViewportSize({ width, height: 850 });
    await p.waitForTimeout(750);
    await p.screenshot({
      path: "test-results/lens" + width + ".png",
      fullPage: true,
    });
    expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBe(
      width,
    );
  }
});
test("vault resolves three locks from the input", async ({ page: p }) => {
  await p.goto("/#lens/vault");
  await button(p, "45s speed run").click();
  await button(p, "Start breach").click();
  for (let n = 2; n <= 4; n++) {
    const target = Number(
      (await p.locator(".breach h3").innerText()).split("→")[1],
    );
    const tiles = p.locator(".nodes button");
    const values = (await tiles.allTextContents()).map(Number);
    for (let mask = 1; mask < 2 ** values.length; mask++) {
      const indices = values.map((_, i) => i).filter((i) => mask & (1 << i));
      if (
        indices.length === n &&
        indices.reduce((s, i) => s + values[i], 0) === target
      ) {
        for (const i of indices) await tiles.nth(i).click();
        break;
      }
    }
    if (n < 4) await button(p, "Open next lock").click();
  }
  await expect(p.getByText("Vault cracked!")).toBeVisible();
});
test("preserve quoted labels and reject ambiguous data", () => {
  const data = parseSheet('place,value\n"A,B",2\nD,6');
  expect(data.rows[0][0]).toBe("A,B");
  expect(advise(data, "Average value", 0).answer).toContain("= 4");
  expect(() => parseSheet("a,a\n1,2")).toThrow();
  expect(() => parseSheet("a,b\n1")).toThrow();
});

test("dashboard photo and follow-up printed question", async ({ page: p }) => {
  test.setTimeout(60000);
  await p.goto("/#lens");
  for (const [mode, line] of [
    ["Dashboard", "Sales 540"],
    ["Question", "Show total sales"],
  ]) {
    await button(p, mode).click();
    const png = await p.evaluate((text) => {
      const canvas = document.createElement("canvas");
      canvas.width = 720;
      canvas.height = 260;
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, 720, 260);
      ctx.fillStyle = "black";
      ctx.font = "52px sans-serif";
      if (text === "Sales 540") {
        ctx.fillText("Sales", 35, 85);
        ctx.fillText("540", 35, 195);
      } else ctx.fillText(text, 35, 85);
      return canvas.toDataURL().split(",")[1];
    }, line);
    await p.locator('input[accept="image/*"]').setInputFiles({
      name: "scan.png",
      mimeType: "image/png",
      buffer: Buffer.from(png, "base64"),
    });
    if (mode === "Dashboard")
      await expect(p.locator("textarea")).toHaveValue(/Sales,540/i, {
        timeout: 20000,
      });
    else
      await expect(p.getByLabel("Question or SQL")).toHaveValue(
        /show total sales/i,
        { timeout: 20000 },
      );
  }
  await expect(p.locator("textarea")).toHaveValue(/Sales,540/i);
  await button(p, "Analyze · Excel / BI").click();
  await expect(p.locator(".report")).toContainText("Sales · 540");
  await expect(p.locator(".report")).toContainText("SELECTEDVALUE");
});
test("analyst groups rows and adapts dashboard recommendations", async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 360, height: 800 });
  await p.goto("/#lens");
  await p
    .locator("textarea")
    .fill(
      "region,date,sales\nEast,2026-01,25\nWest,2026-02,36\nEast,2026-02,20",
    );
  await button(p, "Analyze · Excel / BI").click();
  const report = p.locator(".report");
  await expect(report).toContainText("East (45)");
  await expect(report).toContainText("=SUM(C2:C4)");
  await p.getByLabel("Group by").selectOption("date");
  await expect(report).toContainText("line chart");
  await expect(report).toContainText("2026-02 · 31");
  await p.getByLabel("Calculation").selectOption("Average");
  await expect(report).toContainText("AVERAGE('data'[sales])");
  expect(await report.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  );
});
