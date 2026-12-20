import { clerk } from "@clerk/testing/playwright";
import { expect, type Browser, type Page } from "@playwright/test";

/**
 * Sign in as a test user, then confirm the session survives a page load
 * (the header shows Clerk's user menu). Clerk can redirect (a "handshake")
 * around sign-in, which sometimes interrupts it, so retry.
 */
export async function signIn(page: Page, emailAddress: string) {
  for (let attempt = 1; ; attempt++) {
    try {
      await page.waitForLoadState("networkidle");
      await clerk.signIn({ page, emailAddress });
      await page.goto("/");
      await expect(
        page.getByRole("button", { name: "Open user menu" })
      ).toBeVisible({ timeout: 10_000 });
      return;
    } catch (error) {
      if (attempt >= 3) throw error;
      await page.goto("/");
    }
  }
}

/** A fresh browser context signed in as the given user. */
export async function signedInPage(browser: Browser, emailAddress: string) {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto("/");
  await signIn(page, emailAddress);
  return page;
}

/** Set interests and city through the Explore banner, if not done yet. */
export async function completeOnboarding(page: Page) {
  await page.goto("/explore");
  const setUp = page.getByRole("button", { name: "Set up" });
  const shown = await setUp
    .waitFor({ state: "visible", timeout: 10_000 })
    .then(() => true)
    .catch(() => false);
  if (!shown) return;

  await setUp.click();
  const dialog = page.getByRole("dialog", { name: /what interests you/i });
  for (const interest of ["Technology", "Music", "Food & Drink"]) {
    await dialog.getByRole("button", { name: interest }).click();
  }
  await dialog.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("combobox", { name: "City", exact: true }).click();
  await page.getByRole("option", { name: "Kigali" }).click();
  await page.getByRole("button", { name: "Complete Setup" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(setUp).toBeHidden();
}
