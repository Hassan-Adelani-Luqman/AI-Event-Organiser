// @vitest-environment node
// (emailDelivery is a Node action: its QR attachment uses Node APIs)
import { convexTest } from "convex-test";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { brevoRequest, parseSender } from "./lib/email";
import schema from "./schema";
import { modules } from "./test.setup";

const email = {
  kind: "ticket",
  to: "ada@example.com",
  toName: "Ada",
  subject: "Your ticket",
  html: "<p>Hi</p>",
  text: "Hi",
};

async function queue(t: ReturnType<typeof convexTest>, extra = {}) {
  return await t.run(async (ctx) => {
    const { queueEmail } = await import("./lib/email");
    return await queueEmail(ctx, { ...email, ...extra });
  });
}

describe("email delivery", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(console, "log").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  test("logs instead of sending when no provider is configured", async () => {
    const t = convexTest(schema, modules);
    const emailId = await queue(t);
    await t.finishAllScheduledFunctions(vi.runAllTimers);

    const stored = await t.run((ctx) => ctx.db.get(emailId));
    expect(stored).toMatchObject({ status: "logged", attempts: 1 });
  });

  test("sends through Brevo with the ticket attachments", async () => {
    vi.stubEnv("BREVO_API_KEY", "brevo-key");
    vi.stubEnv("EMAIL_FROM", "Spott Tickets <tickets@example.com>");
    const fetchMock = vi.fn(async () => new Response("{}", { status: 201 }));
    vi.stubGlobal("fetch", fetchMock);

    const t = convexTest(schema, modules);
    const emailId = await queue(t, { ics: "BEGIN:VCALENDAR", qrCode: "ticket-123" });
    await t.finishAllScheduledFunctions(vi.runAllTimers);

    expect((await t.run((ctx) => ctx.db.get(emailId)))?.status).toBe("sent");
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.brevo.com/v3/smtp/email");
    expect((init.headers as Record<string, string>)["api-key"]).toBe("brevo-key");
    const body = JSON.parse(String(init.body));
    expect(body.sender).toEqual({ name: "Spott Tickets", email: "tickets@example.com" });
    expect(body.to).toEqual([{ email: "ada@example.com", name: "Ada" }]);
    expect(body.attachment.map((a: { name: string }) => a.name)).toEqual([
      "invite.ics",
      "ticket-qr.png",
    ]);
  });

  test("retries a failed send, then gives up after three attempts", async () => {
    vi.stubEnv("BREVO_API_KEY", "brevo-key");
    const fetchMock = vi.fn(async () => new Response("down", { status: 503 }));
    vi.stubGlobal("fetch", fetchMock);

    const t = convexTest(schema, modules);
    const emailId = await queue(t);
    await t.finishAllScheduledFunctions(vi.runAllTimers);

    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(await t.run((ctx) => ctx.db.get(emailId))).toMatchObject({
      status: "failed",
      attempts: 3,
    });
  });
});

describe("email helpers", () => {
  test("parseSender reads a name and address", () => {
    expect(parseSender("Spott <hi@example.com>")).toEqual({ name: "Spott", email: "hi@example.com" });
    expect(parseSender("hi@example.com")).toEqual({ name: "Spott", email: "hi@example.com" });
  });

  test("brevoRequest leaves out empty attachments", () => {
    expect(brevoRequest({ name: "S", email: "s@x.com" }, email, [])).not.toHaveProperty("attachment");
  });
});
