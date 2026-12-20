import { expect, test } from "@playwright/test";

test.describe("public pages", () => {
  test("landing page links to explore", async ({ page }) => {
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: /create amazing/i })
    ).toBeVisible();
    await page.getByRole("link", { name: "Get Started" }).click();
    await expect(page).toHaveURL(/\/explore$/);
    await expect(
      page.getByRole("heading", { name: "Discover Events" })
    ).toBeVisible();
  });

  test("explore works without signing in", async ({ page }) => {
    await page.goto("/explore");
    await expect(
      page.getByRole("heading", { name: "Browse by Category" })
    ).toBeVisible();
  });

  test("protected pages redirect to sign-in", async ({ page }) => {
    await page.goto("/my-tickets");
    await expect(page).toHaveURL(/\/sign-in/);
  });

  test("pressing Enter in search shows all matching events", async ({ page }) => {
    await page.goto("/explore");
    // The header has a desktop and a mobile search box; use the visible one
    const search = page.getByRole("searchbox", { name: "Search events" }).first();
    await search.fill("Kigali");
    await search.press("Enter");
    await expect(page).toHaveURL(/\/search\?q=Kigali$/);
    await expect(page.getByText(/upcoming events? matching/)).toBeVisible();
    await expect(page.getByText("Kigali Frontend Night", { exact: false }).first()).toBeVisible();
  });
});
