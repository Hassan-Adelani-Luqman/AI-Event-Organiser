import { expect, test, type Page } from "@playwright/test";
import { completeOnboarding, signedInPage } from "./helpers";
import { ATTENDEE_EMAIL, ORGANIZER_EMAIL } from "./users";

/**
 * Pick the 15th of next month in the first date picker still unset (a
 * picker's button reads "Pick date" until a date is chosen).
 */
async function pickNextMonth15th(page: Page) {
  await page.getByRole("button", { name: "Pick date" }).first().click();
  const picker = page.locator('[data-slot="popover-content"][data-state="open"]');
  await picker.getByRole("button", { name: /next month/i }).click();
  await picker.getByRole("gridcell").getByRole("button", { name: /15th/ }).click();
  await page.keyboard.press("Escape");
  // Wait for the popover to finish closing before opening another
  await expect(page.locator('[data-slot="popover-content"]')).toHaveCount(0);
}

test("organizer creates an event, an attendee registers and is checked in", async ({
  browser,
}) => {
  test.setTimeout(180_000);
  const title = `E2E Kigali Meetup ${Date.now()}`;

  // The organizer creates an event in Kigali
  const organizer = await signedInPage(browser, ORGANIZER_EMAIL);
  await organizer.goto("/create-event");
  await organizer.getByPlaceholder("Event Name").fill(title);
  await pickNextMonth15th(organizer);
  await organizer.locator('input[type="time"]').nth(0).fill("18:00");
  await pickNextMonth15th(organizer);
  await organizer.locator('input[type="time"]').nth(1).fill("21:00");
  await organizer.getByRole("combobox").filter({ hasText: "Select category" }).click();
  await organizer.getByRole("option", { name: /Technology/ }).click();
  await organizer.getByRole("combobox", { name: "City", exact: true }).click();
  await organizer.getByRole("option", { name: "Kigali" }).click();
  await organizer
    .getByPlaceholder("Tell people about your event...")
    .fill("An evening of talks from people building products in Kigali.");
  await organizer.getByRole("button", { name: "Create Event" }).click();

  await expect(organizer).toHaveURL(/\/my-events$/);
  await organizer.getByText(title).click();
  await expect(organizer).toHaveURL(/\/my-events\/[a-z0-9]+$/);
  await expect(
    organizer.getByRole("heading", { level: 1, name: title })
  ).toBeVisible();
  const dashboardUrl = organizer.url();
  await organizer.getByRole("button", { name: "View" }).click();
  await expect(organizer).toHaveURL(/\/events\//);
  const eventUrl = organizer.url();
  // Times are shown in Kigali time, and the organizer can manage it
  await expect(organizer.getByText("6:00 PM - 9:00 PM")).toBeVisible();
  await expect(
    organizer.getByRole("button", { name: "Manage Event" })
  ).toBeVisible();

  // An attendee finds it and registers
  const attendee = await signedInPage(browser, ATTENDEE_EMAIL);
  await completeOnboarding(attendee);
  await attendee.goto(eventUrl);
  await attendee.getByRole("button", { name: "Register for Event" }).click();
  await attendee.getByLabel(/Phone/).fill("0788 123 456");
  await attendee.getByRole("button", { name: "Register", exact: true }).click();
  await expect(attendee.getByText("You're All Set!")).toBeVisible();
  await attendee.getByRole("button", { name: "Close" }).first().click();
  await expect(attendee.getByText("You're registered!")).toBeVisible();
  await attendee.getByRole("button", { name: "View Ticket" }).click();
  await expect(attendee).toHaveURL(/\/my-tickets$/);
  await expect(attendee.getByText(title)).toBeVisible();

  // ...cancels, which no longer locks them out, and registers again
  await attendee
    .locator('[data-slot="card"]', { hasText: title })
    .getByRole("button", { name: "Cancel registration" })
    .click();
  await attendee
    .getByRole("alertdialog")
    .getByRole("button", { name: "Cancel registration" })
    .click();
  await expect(attendee.getByRole("heading", { name: "Cancelled" })).toBeVisible();
  await attendee.goto(eventUrl);
  await expect(attendee.getByText("You cancelled your registration.")).toBeVisible();
  await attendee.getByRole("button", { name: "Register Again" }).click();
  await attendee.getByLabel(/Phone/).fill("0788 123 456");
  await attendee.getByRole("button", { name: "Register", exact: true }).click();
  await expect(attendee.getByText("You're All Set!")).toBeVisible();

  // The organizer checks them in from the dashboard
  await organizer.goto(dashboardUrl);
  await expect(organizer.getByText("+250 788 123 456")).toBeVisible();
  await organizer.getByRole("button", { name: "Check In" }).click();
  await expect(organizer.getByText("Attendee checked in successfully")).toBeVisible();
  await expect(organizer.getByRole("tab", { name: "Checked In (1)" })).toBeVisible();

  // With people registered, the event can't be deleted, only cancelled
  await expect(organizer.getByRole("button", { name: "Delete" })).toHaveCount(0);
  await organizer.getByRole("button", { name: "Cancel event" }).click();
  await organizer
    .getByRole("alertdialog")
    .getByRole("button", { name: "Cancel event" })
    .click();
  await expect(organizer.getByText("You cancelled this event.")).toBeVisible();

  // ...and attendees are told
  await attendee.goto(eventUrl);
  await expect(
    attendee.getByText("This event has been cancelled by the organizer.")
  ).toBeVisible();
  await attendee.goto("/my-tickets");
  await expect(
    attendee
      .locator('[data-slot="card"]', { hasText: title })
      .getByText("Cancelled", { exact: true })
  ).toBeVisible();
});

test("city pages list events in that city", async ({ page }) => {
  await page.goto("/explore/musanze");
  await expect(page.getByRole("heading", { name: "Events in Musanze" })).toBeVisible();
  await expect(page.getByText("Northern Province, Rwanda")).toBeVisible();

  await page.goto("/explore/gurugram-haryana");
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
});

test("the create form explains what's missing", async ({ browser }) => {
  const organizer = await signedInPage(browser, ORGANIZER_EMAIL);
  await organizer.goto("/create-event");
  await expect(organizer.getByRole("button", { name: "Open user menu" })).toBeVisible();
  await organizer.getByLabel("Paid").check();
  await organizer.getByRole("button", { name: "Create Event" }).click();

  await expect(organizer.getByText("Title must be at least 5 characters")).toBeVisible();
  await expect(organizer.getByText("Enter a ticket price for a paid event")).toBeVisible();
  await expect(organizer).toHaveURL(/\/create-event$/);
});

test("an organizer can edit their event", async ({ browser }) => {
  const title = `E2E Edit Me ${Date.now()}`;
  const organizer = await signedInPage(browser, ORGANIZER_EMAIL);

  await organizer.goto("/create-event");
  await organizer.getByPlaceholder("Event Name").fill(title);
  await pickNextMonth15th(organizer);
  await organizer.locator('input[type="time"]').nth(0).fill("10:00");
  await pickNextMonth15th(organizer);
  await organizer.locator('input[type="time"]').nth(1).fill("12:00");
  await organizer.getByRole("combobox").filter({ hasText: "Select category" }).click();
  await organizer.getByRole("option", { name: /Education/ }).click();
  await organizer.getByRole("combobox", { name: "City", exact: true }).click();
  await organizer.getByRole("option", { name: "Huye" }).click();
  await organizer
    .getByPlaceholder("Tell people about your event...")
    .fill("A morning workshop on spreadsheets for small businesses.");
  await organizer.getByRole("button", { name: "Create Event" }).click();
  await expect(organizer).toHaveURL(/\/my-events$/);

  await organizer.getByText(title).click();
  await expect(organizer).toHaveURL(/\/my-events\/[a-z0-9]+$/);
  await organizer.getByRole("button", { name: "Edit" }).click();
  await expect(organizer.getByRole("heading", { name: "Edit Event" })).toBeVisible();
  // The form starts with the event's current details, in Kigali time
  await expect(organizer.getByPlaceholder("Event Name")).toHaveValue(title);
  await expect(organizer.locator('input[type="time"]').nth(0)).toHaveValue("10:00");

  await organizer.getByPlaceholder("Event Name").fill(`${title} (updated)`);
  await organizer.locator('input[type="time"]').nth(1).fill("13:00");
  await organizer.getByRole("button", { name: "Save changes" }).click();

  await expect(organizer).toHaveURL(/\/my-events\/[a-z0-9]+$/);
  await expect(
    organizer.getByRole("heading", { level: 1, name: `${title} (updated)` })
  ).toBeVisible();
  await organizer.getByRole("button", { name: "View" }).click();
  await expect(organizer.getByText("10:00 AM - 1:00 PM")).toBeVisible();
});

test("online events share their link only with registered attendees", async ({
  browser,
}) => {
  const title = `E2E Online Talk ${Date.now()}`;
  const link = "https://meet.example.com/spott-e2e";
  const organizer = await signedInPage(browser, ORGANIZER_EMAIL);

  await organizer.goto("/create-event");
  await organizer.getByPlaceholder("Event Name").fill(title);
  await pickNextMonth15th(organizer);
  await organizer.locator('input[type="time"]').nth(0).fill("19:00");
  await pickNextMonth15th(organizer);
  await organizer.locator('input[type="time"]').nth(1).fill("20:00");
  await organizer.getByRole("combobox").filter({ hasText: "Select category" }).click();
  await organizer.getByRole("option", { name: /Technology/ }).click();
  await organizer.getByLabel("Online").check();
  await organizer.getByLabel("Meeting link").fill(link);
  await organizer
    .getByPlaceholder("Tell people about your event...")
    .fill("An online talk about building for mobile-first audiences.");
  await organizer.getByRole("button", { name: "Create Event" }).click();
  await expect(organizer).toHaveURL(/\/my-events$/);
  await organizer.getByText(title).click();
  await expect(organizer).toHaveURL(/\/my-events\/[a-z0-9]+$/);
  await organizer.getByRole("button", { name: "View" }).click();
  await expect(organizer).toHaveURL(/\/events\//);
  const eventUrl = organizer.url();
  await expect(organizer.getByRole("link", { name: "Join online" })).toHaveAttribute(
    "href",
    link
  );

  const attendee = await signedInPage(browser, ATTENDEE_EMAIL);
  await attendee.goto(eventUrl);
  await expect(
    attendee.getByText("The link to join appears here once you register.")
  ).toBeVisible();
  await expect(attendee.getByRole("link", { name: "Join online" })).toHaveCount(0);

  await attendee.getByRole("button", { name: "Register for Event" }).click();
  await attendee.getByRole("button", { name: "Register", exact: true }).click();
  await attendee.getByRole("button", { name: "Close" }).first().click();
  await expect(attendee.getByRole("link", { name: "Join online" })).toHaveAttribute(
    "href",
    link
  );
});

test("the cover photo picker credits the photographer", async ({ browser }) => {
  const organizer = await signedInPage(browser, ORGANIZER_EMAIL);
  await organizer.goto("/create-event");
  // Wait for Clerk to load, as the picker needs to know who's signed in
  await expect(organizer.getByRole("button", { name: "Open user menu" })).toBeVisible();
  await organizer.getByText("Click to add cover image").click();

  const dialog = organizer.getByRole("dialog", { name: "Choose Cover Image" });
  const firstPhoto = dialog.getByRole("figure").first();
  await expect(firstPhoto).toBeVisible({ timeout: 20_000 });
  const photographer = (await firstPhoto.locator("figcaption").textContent())!.trim();
  await firstPhoto.getByRole("button").click();

  await expect(dialog).toBeHidden();
  await expect(organizer.getByText(`Photo by ${photographer} on Unsplash`)).toBeVisible();
});
