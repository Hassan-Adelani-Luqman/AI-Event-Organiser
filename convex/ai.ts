import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import { action, internalMutation } from "./_generated/server";
import {
  DEFAULT_GEMINI_MODEL,
  GENERATED_EVENT_SCHEMA,
  PROMPT_LIMITS,
  SYSTEM_INSTRUCTION,
  parseGeneratedEvent,
  type GeneratedEvent,
} from "./lib/aiEvent";
import { consumeRateLimit } from "./lib/rateLimit";

export const GENERATIONS_PER_HOUR = 10;

export const consumeGenerationQuota = internalMutation({
  args: { tokenIdentifier: v.string() },
  handler: async (ctx, { tokenIdentifier }) => {
    await consumeRateLimit(ctx, `ai-generate:${tokenIdentifier}`, {
      limit: GENERATIONS_PER_HOUR,
      windowMs: 60 * 60 * 1000,
    });
  },
});

// Draft event details from an organizer's description, using Gemini.
// Needs GEMINI_API_KEY (and optionally GEMINI_MODEL) in the Convex env.
export const generateEventDetails = action({
  args: { prompt: v.string() },
  handler: async (ctx, args): Promise<GeneratedEvent> => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new ConvexError("Sign in to generate events with AI");
    }

    const idea = args.prompt.trim();
    if (idea.length < PROMPT_LIMITS.min) {
      throw new ConvexError("Describe your event in a little more detail");
    }
    if (idea.length > PROMPT_LIMITS.max) {
      throw new ConvexError(
        `Keep the description under ${PROMPT_LIMITS.max} characters`
      );
    }

    await ctx.runMutation(internal.ai.consumeGenerationQuota, {
      tokenIdentifier: identity.tokenIdentifier,
    });

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.error("GEMINI_API_KEY is not set in the Convex environment");
      throw new ConvexError("AI generation isn't available right now");
    }
    const model = process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
          contents: [{ role: "user", parts: [{ text: idea }] }],
          generationConfig: {
            responseMimeType: "application/json",
            responseSchema: GENERATED_EVENT_SCHEMA,
          },
        }),
      }
    );

    if (!response.ok) {
      console.error(
        `Gemini request failed (${response.status}): ${await response.text()}`
      );
      throw new ConvexError("AI generation failed. Please try again.");
    }

    const body = await response.json();
    return parseGeneratedEvent(body?.candidates?.[0]?.content?.parts?.[0]?.text);
  },
});
