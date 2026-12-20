import { expect, test } from "@playwright/test";
import { signIn } from "./helpers";
import { ORGANIZER_EMAIL } from "./users";

test("a guest registers without an account and manages their ticket", async ({ page }) => {
  const email = `guest-${Date.now()}@example.com`;

  // A seeded event, reached by browsing
  await page.goto("/explore/huye");
  await page.getByRole("heading", { level: 3 }).first().click();
  await expect(page).toHaveURL(/\/events\//);
  const eventUrl = page.url();

  await page.getByRole("button", { name: "Register for Event" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText("No account needed.")).toBeVisible();
  await dialog.getByLabel("Full Name").fill("Grace Guest");
  await dialog.getByLabel("Email", { exact: true }).fill(email);
  await dialog.getByRole("button", { name: "Register", exact: true }).click();
  await expect(dialog.getByText(`We've emailed your ticket to ${email}`)).toBeVisible();

  // The ticket page works from its link, without signing in
  await dialog.getByRole("button", { name: "View My Ticket" }).click();
  await expect(page).toHaveURL(/\/tickets\/[0-9a-f-]{36}$/);
  const ticketUrl = page.url();
  await expect(page.getByRole("heading", { name: "Grace Guest" })).toBeVisible();
  await expect(page.getByText("Show this QR code at the entrance.")).toBeVisible();

  // This browser remembers the registration on the event page
  await page.goto(eventUrl);
  await expect(page.getByText("You're registered!")).toBeVisible();

  // Cancel from the ticket link
  await page.goto(ticketUrl);
  await page.getByRole("button", { name: "Cancel my registration" }).click();
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: "Cancel registration" })
    .click();
  await expect(page.getByText("You cancelled this registration.")).toBeVisible();
  await expect(page.getByText("Show this QR code at the entrance.")).toHaveCount(0);
});

test("find my tickets never reveals whether an email has tickets", async ({ page }) => {
  await page.goto("/tickets/find");
  const email = `nobody-${Date.now()}@example.com`;
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Email my tickets" }).click();
  await expect(
    page.getByText(`If ${email} has upcoming tickets, we've emailed links to them.`)
  ).toBeVisible();
});

test("anyone can start an event; the draft survives signing in", async ({ page }) => {
  const title = `Draft Before Sign In ${Date.now()}`;
  await page.goto("/create-event");
  // Clerk has loaded once the header offers Sign In
  await expect(page.getByRole("button", { name: "Sign In" })).toBeVisible();
  await page.getByPlaceholder("Event Name").fill(title);

  // Publishing asks for sign-in instead of losing the work
  await page.getByRole("button", { name: "Create Event" }).click();
  await expect(page.getByText("Your draft is saved in this browser.")).toBeVisible();
  await page.keyboard.press("Escape");

  await signIn(page, ORGANIZER_EMAIL);
  await page.goto("/create-event");
  await expect(page.getByPlaceholder("Event Name")).toHaveValue(title);
});
