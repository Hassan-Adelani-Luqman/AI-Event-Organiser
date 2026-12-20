import { createClerkClient } from "@clerk/backend";
import { clerkSetup } from "@clerk/testing/playwright";
import { test as setup } from "@playwright/test";
import { ATTENDEE_EMAIL, ORGANIZER_EMAIL } from "./users";

setup.describe.configure({ mode: "serial" });

/** Clerk's API occasionally fails with a network error; try again. */
async function withRetry<T>(run: () => Promise<T>, attempts = 3): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await run();
    } catch (error) {
      if (attempt >= attempts) throw error;
      await new Promise((resolve) => setTimeout(resolve, 2000 * attempt));
    }
  }
}

setup("get a Clerk testing token", async () => {
  await withRetry(() => clerkSetup());
});

setup("make sure the test users exist", async () => {
  const secretKey = process.env.CLERK_SECRET_KEY;
  if (!secretKey?.startsWith("sk_test_")) {
    throw new Error("E2E tests need a development-instance CLERK_SECRET_KEY");
  }
  const clerk = createClerkClient({ secretKey });

  for (const [email, firstName] of [
    [ATTENDEE_EMAIL, "Ada"],
    [ORGANIZER_EMAIL, "Olu"],
  ]) {
    const existing = await withRetry(() =>
      clerk.users.getUserList({ emailAddress: [email] })
    );
    if (existing.data.length === 0) {
      await withRetry(() =>
        clerk.users.createUser({
          emailAddress: [email],
          firstName,
          lastName: "Tester",
          skipPasswordRequirement: true,
        })
      );
    }
  }
});
