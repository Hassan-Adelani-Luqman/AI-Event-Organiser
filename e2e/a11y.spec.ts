import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

async function seriousViolations(page: import("@playwright/test").Page) {
  const results = await new AxeBuilder({ page }).analyze();
  return results.violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .map((v) => `${v.id}: ${v.nodes.length} × ${v.nodes[0]?.target.join(" ")}`);
}

for (const path of ["/", "/explore", "/explore/kigali", "/tickets/find", "/privacy"]) {
  test(`${path} has no serious accessibility problems`, async ({ page }) => {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    expect(await seriousViolations(page)).toEqual([]);
  });
}

test("an event page has no serious accessibility problems", async ({ page }) => {
  await page.goto("/explore/kigali");
  await page.getByRole("heading", { level: 3 }).first().click();
  await expect(page).toHaveURL(/\/events\//);
  await page.waitForLoadState("networkidle");
  expect(await seriousViolations(page)).toEqual([]);
});

test("event cards and categories work from the keyboard", async ({ page }) => {
  await page.goto("/explore");
  const tech = page.getByRole("link", { name: /^💻 Technology/ });
  await tech.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/explore\/tech$/);
});
