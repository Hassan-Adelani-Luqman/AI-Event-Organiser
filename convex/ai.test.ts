import { convexTest } from "convex-test";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { GENERATIONS_PER_HOUR } from "./ai";
import { api } from "./_generated/api";
import schema from "./schema";
import { modules } from "./test.setup";

const organizer = { name: "Olu", email: "olu@example.com", subject: "olu" };
const prompt = "An evening meetup for frontend developers in Kigali";

function geminiReply(event: object, status = 200) {
  return new Response(
    JSON.stringify({
      candidates: [{ content: { parts: [{ text: JSON.stringify(event) }] } }],
    }),
    { status }
  );
}

const suggestion = {
  title: "Kigali Frontend Night",
  description: "Lightning talks and demos from frontend developers in Kigali.",
  category: "tech",
  suggestedCapacity: 40,
  suggestedTicketType: "free",
};

describe("generateEventDetails", () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    fetchMock = vi.fn(async () => geminiReply(suggestion));
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  test("returns validated suggestions", async () => {
    const t = convexTest(schema, modules);
    const result = await t
      .withIdentity(organizer)
      .action(api.ai.generateEventDetails, { prompt });

    expect(result).toEqual(suggestion);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toContain("generativelanguage.googleapis.com");
    expect(init.headers["x-goog-api-key"]).toBe("test-key");
    expect(JSON.parse(init.body).contents[0].parts[0].text).toBe(prompt);
  });

  test("requires sign-in", async () => {
    const t = convexTest(schema, modules);
    await expect(
      t.action(api.ai.generateEventDetails, { prompt })
    ).rejects.toThrow(/Sign in/);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("rejects prompts that are too short", async () => {
    const t = convexTest(schema, modules);
    await expect(
      t.withIdentity(organizer).action(api.ai.generateEventDetails, {
        prompt: "party",
      })
    ).rejects.toThrow(/more detail/);
  });

  test("limits how often one user can generate", async () => {
    const t = convexTest(schema, modules);
    const asOrganizer = t.withIdentity(organizer);
    for (let i = 0; i < GENERATIONS_PER_HOUR; i++) {
      await asOrganizer.action(api.ai.generateEventDetails, { prompt });
    }
    await expect(
      asOrganizer.action(api.ai.generateEventDetails, { prompt })
    ).rejects.toThrow(/too often/);
  });

  test("reports a failed Gemini request without leaking details", async () => {
    fetchMock.mockResolvedValueOnce(new Response("quota exceeded", { status: 429 }));
    vi.spyOn(console, "error").mockImplementation(() => {});
    const t = convexTest(schema, modules);
    await expect(
      t.withIdentity(organizer).action(api.ai.generateEventDetails, { prompt })
    ).rejects.toThrow("AI generation failed. Please try again.");
  });
});
