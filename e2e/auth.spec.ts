import { expect, test } from "@playwright/test";
import { signIn } from "./helpers";
import { ATTENDEE_EMAIL } from "./users";

// Protected pages used to crash when their queries ran before the Clerk
// session reached Convex.
test("a signed-in user can open their tickets", async ({ page }) => {
  await page.goto("/");
  await signIn(page, ATTENDEE_EMAIL);

  await page.goto("/my-tickets");
  await expect(page.getByRole("heading", { name: "My Tickets" })).toBeVisible();
  await expect(page.getByRole("link", { name: /create event/i })).toBeVisible();
});
