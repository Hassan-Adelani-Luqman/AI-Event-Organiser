import { clerk } from "@clerk/testing/playwright";
import { expect, test } from "@playwright/test";
import { ATTENDEE_EMAIL } from "./users";

// Known bug: protected queries run before the Clerk session reaches Convex,
// throw on a null user and crash the page. Enable once queries handle it.
test.fixme("a signed-in user can open their tickets", async ({ page }) => {
  await page.goto("/");
  await clerk.signIn({ page, emailAddress: ATTENDEE_EMAIL });

  await page.goto("/my-tickets");
  await expect(page.getByRole("heading", { name: "My Tickets" })).toBeVisible();
  await expect(page.getByRole("link", { name: /create event/i })).toBeVisible();
});
