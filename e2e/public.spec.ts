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
});
