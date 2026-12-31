import "server-only";
import { NextResponse } from "next/server";
import { z } from "zod";
import { trustedOrigins } from "@/lib/site";
import { fieldErrors } from "@/lib/validation/common";
import { auth } from "@/server/auth";
import { AppError } from "@/server/errors";
import { rateLimit } from "@/server/rate-limit";
import type { SessionUser } from "@/server/session";

const MAX_JSON_BYTES = 250_000;

export function errorResponse(e: unknown) {
  let err: AppError;
  if (e instanceof AppError) err = e;
  else if (e instanceof z.ZodError) err = new AppError("INVALID", "Check the highlighted fields.", fieldErrors(e));
  else {
    console.error("[api] unexpected error", e);
    err = new AppError("INTERNAL", "Something went wrong on our side. Please try again.");
  }
  return NextResponse.json(
    { error: { code: err.code, message: err.message, fields: err.fields } },
    { status: err.status, headers: { "Cache-Control": "no-store" } },
  );
}

function assertSameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  const allowed = [...trustedOrigins(), new URL(req.url).origin];
  if ((origin && !allowed.includes(origin)) || req.headers.get("sec-fetch-site") === "cross-site") {
    throw new AppError("FORBIDDEN", "This request came from another site.");
  }
}

/** Reads one uploaded file and the text fields beside it, refusing oversized requests before reading them. */
export async function readUpload(req: Request, maxBytes: number, tooBig: string) {
  if (Number(req.headers.get("content-length") ?? Infinity) > maxBytes + 10_000) throw new AppError("INVALID", tooBig);
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) throw new AppError("INVALID", "Choose a photo to upload.");
  if (file.size > maxBytes) throw new AppError("INVALID", tooBig);
  return { file, field: (name: string) => String(form?.get(name) ?? "") };
}

/** Parses a JSON body with a size cap and validates it. */
export async function readJson<T extends z.ZodType>(req: Request, schema: T): Promise<z.output<T>> {
  const text = await req.text();
  if (Buffer.byteLength(text) > MAX_JSON_BYTES) throw new AppError("INVALID", "That request is too large.");
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new AppError("INVALID", "The request wasn't valid JSON.");
  }
  return schema.parse(json);
}

type Handler<P> = (args: { user: SessionUser; req: Request; params: P }) => Promise<unknown>;

/**
 * Wraps every private API route. The user comes only from the verified session
 * cookie. Handlers pass `user.id` to a service, and services put it in every query.
 */
export function userRoute<P = Record<string, never>>(handler: Handler<P>) {
  return async (req: Request, ctx: { params: Promise<P> }) => {
    try {
      const mutation = req.method !== "GET" && req.method !== "HEAD";
      if (mutation) assertSameOrigin(req);
      const session = await auth().api.getSession({ headers: req.headers });
      if (!session) throw new AppError("UNAUTHENTICATED", "Please sign in again.");
      const { id, name, email, image } = session.user;
      if (mutation) await rateLimit("write", id, 120, 60);
      const data = await handler({ user: { id, name, email, image: image ?? null }, req, params: await ctx.params });
      if (data instanceof Response) return data; // file downloads
      return NextResponse.json({ data: data ?? null }, { headers: { "Cache-Control": "no-store" } });
    } catch (e) {
      return errorResponse(e);
    }
  };
}
