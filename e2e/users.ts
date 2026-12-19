// Clerk treats "+clerk_test" addresses as test accounts: no real email is
// sent and verification codes are always 424242.
export const ATTENDEE_EMAIL =
  process.env.E2E_ATTENDEE_EMAIL ?? "spott-attendee+clerk_test@example.com";
export const ORGANIZER_EMAIL =
  process.env.E2E_ORGANIZER_EMAIL ?? "spott-organizer+clerk_test@example.com";
