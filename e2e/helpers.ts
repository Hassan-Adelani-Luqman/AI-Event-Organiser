import { clerk } from "@clerk/testing/playwright";
import type { Browser, Page } from "@playwright/test";

/**
 * Sign in as a test user. Clerk can redirect (a "handshake") while the
 * session is being set, which interrupts the helper, so retry once.
 */
export async function signIn(page: Page, emailAddress: string) {
  for (let attempt = 1; ; attempt++) {
    try {
      await page.waitForLoadState("networkidle");
      await clerk.signIn({ page, emailAddress });
      return;
    } catch (error) {
      if (attempt >= 2) throw error;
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
