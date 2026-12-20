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
  await expect(page.getByRole("button", { name: "Open user menu" })).toBeVisible();
});

test("onboarding is optional and never blocks a page", async ({ browser }) => {
  // A brand-new user (unique email), so onboarding hasn't been done
  const { createClerkClient } = await import("@clerk/backend");
  const clerkApi = createClerkClient({ secretKey: process.env.CLERK_SECRET_KEY! });
  const email = `spott-new-${Date.now()}+clerk_test@example.com`;
  const user = await clerkApi.users.createUser({
    emailAddress: [email],
    firstName: "New",
    skipPasswordRequirement: true,
  });

  try {
    const page = await (await browser.newContext()).newPage();
    await page.goto("/");
    await signIn(page, email);
    await page.goto("/explore");
    await expect(page.getByRole("button", { name: "Set up" })).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(0);

    await page.getByRole("button", { name: "Dismiss" }).click();
    await expect(page.getByRole("button", { name: "Set up" })).toBeHidden();
    await page.reload();
    await expect(page.getByRole("heading", { name: "Discover Events" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Set up" })).toBeHidden();
  } finally {
    await clerkApi.users.deleteUser(user.id);
  }
});
