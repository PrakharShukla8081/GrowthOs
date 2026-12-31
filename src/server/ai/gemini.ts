import "server-only";
import { z } from "zod";
import { env } from "@/server/env";
import { AppError } from "@/server/errors";
import type { ImageType } from "@/server/image";

// Request format: https://ai.google.dev/gemini-api/docs/generate-content/structured-output

export const aiEnabled = () => Boolean(env().GEMINI_API_KEY);

type Part = { text: string } | { inlineData: { mimeType: string; data: string } };
export type Turn = { role: "user" | "model"; parts: Part[] };
export const imagePart = (type: ImageType, bytes: Uint8Array): Part => ({ inlineData: { mimeType: `image/${type}`, data: Buffer.from(bytes).toString("base64") } });

const replySchema = z.object({
  candidates: z.array(z.object({ finishReason: z.string().optional(), content: z.object({ parts: z.array(z.object({ text: z.string().optional(), thought: z.boolean().optional() })).optional() }).optional() })).optional(),
  usageMetadata: z.object({ promptTokenCount: z.number().optional(), candidatesTokenCount: z.number().optional(), thoughtsTokenCount: z.number().optional() }).optional(),
});

const unavailable = (message: string) => new AppError("UNAVAILABLE", message);
const TRY_LATER = "The AI service is busy right now. Please try again in a minute.";

/**
 * Asks Gemini for an answer in a fixed JSON shape and checks it. The model gets no tools
 * and no database access: it only sees the text and pictures passed in here.
 */
export async function generate<S extends z.ZodType>({ system, turns, schema, timeoutMs = 45_000 }: { system: string; turns: Turn[]; schema: S; timeoutMs?: number }) {
  const { GEMINI_API_KEY, GEMINI_MODEL, GEMINI_API_BASE } = env();
  if (!GEMINI_API_KEY) throw unavailable("The AI features aren't set up on this server yet.");
  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: system }] },
    contents: turns,
    generationConfig: { maxOutputTokens: 8192, responseFormat: { text: { mimeType: "APPLICATION_JSON", schema: z.toJSONSchema(schema) } } },
  });
  const deadline = Date.now() + timeoutMs;

  let res: Response | undefined;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      res = await fetch(`${GEMINI_API_BASE}/models/${GEMINI_MODEL}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": GEMINI_API_KEY },
        body,
        signal: AbortSignal.timeout(Math.max(1, deadline - Date.now())),
      });
    } catch (e) {
      console.error(`[ai] request failed: ${e instanceof Error ? e.name : "unknown"}`);
      throw unavailable("The AI service didn't answer in time. Please try again.");
    }
    if (res.status < 500 || deadline - Date.now() < 10_000) break;
    if (attempt === 0) await new Promise((r) => setTimeout(r, 1000));
  }
  if (!res!.ok) {
    // Only the status is logged. The body could repeat what the user wrote.
    console.error(`[ai] Gemini answered HTTP ${res!.status} for model ${GEMINI_MODEL}`);
    if (res!.status === 429 || res!.status >= 500) throw unavailable(TRY_LATER);
    if (res!.status === 401 || res!.status === 403 || res!.status === 404) throw unavailable("The AI features aren't set up correctly on this server.");
    throw unavailable("The AI service couldn't use that request. Try different words or another photo.");
  }

  const parsed = replySchema.safeParse(await res!.json().catch(() => null));
  const candidate = parsed.data?.candidates?.[0];
  const text = candidate?.content?.parts?.filter((p) => !p.thought).map((p) => p.text ?? "").join("").trim();
  if (!text) throw unavailable("The AI couldn't answer that. Try asking in a different way.");
  if (candidate?.finishReason === "MAX_TOKENS") throw unavailable("The answer was too long. Ask for a smaller plan.");

  let json: unknown;
  try {
    json = JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, ""));
  } catch {
    json = undefined;
  }
  const result = schema.safeParse(json);
  if (!result.success) {
    console.error("[ai] the answer did not match the expected shape");
    throw unavailable("The AI's answer wasn't usable. Please try again.");
  }
  const u = parsed.data?.usageMetadata;
  return { data: result.data, usage: { inputTokens: u?.promptTokenCount ?? 0, outputTokens: (u?.candidatesTokenCount ?? 0) + (u?.thoughtsTokenCount ?? 0) } };
}
