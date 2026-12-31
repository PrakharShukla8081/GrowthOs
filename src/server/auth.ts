import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { after } from "next/server";
import { appUrl, trustedOrigins } from "@/lib/site";
import { loginSchema, signupSchema } from "@/lib/validation/auth";
import { db } from "@/server/db";
import { sendPasswordResetEmail } from "@/server/email";
import { env } from "@/server/env";
import { AppError } from "@/server/errors";
import { rateLimit } from "@/server/rate-limit";
import { deleteAvatar } from "@/server/services/avatar";

/** Runs after the response, so timing does not reveal whether an email is registered. */
function inBackground(task: () => Promise<void>) {
  const safe = () => task().catch((e: unknown) => console.error("[auth] background task failed", e));
  try {
    after(safe);
  } catch {
    void safe(); // outside a Next.js request (tests, scripts)
  }
}

async function limitByEmail(name: string, body: unknown, limit: number, windowSeconds: number) {
  const email = (body as { email?: unknown } | null)?.email;
  if (typeof email !== "string") return;
  try {
    await rateLimit(name, email.trim().toLowerCase(), limit, windowSeconds);
  } catch (e) {
    if (e instanceof AppError) throw new APIError("TOO_MANY_REQUESTS", { message: e.message });
    throw e;
  }
}

function createAuth() {
  return betterAuth({
    appName: "GrowthOS",
    baseURL: appUrl(),
    secret: env().BETTER_AUTH_SECRET,
    trustedOrigins: trustedOrigins(),
    database: prismaAdapter(db, { provider: "postgresql" }),
    advanced: { database: { generateId: false } },
    // Names, usernames and photos change through /api/profile, which validates them.
    disabledPaths: ["/update-user"],
    emailAndPassword: {
      enabled: true, // hashed with scrypt
      requireEmailVerification: false,
      minPasswordLength: 8,
      maxPasswordLength: 128,
      resetPasswordTokenExpiresIn: 60 * 60,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, url }) => {
        inBackground(() => sendPasswordResetEmail(user.email, user.name, url));
      },
    },
    session: { expiresIn: 60 * 60 * 24 * 30, updateAge: 60 * 60 * 24 },
    user: {
      deleteUser: {
        enabled: true,
        afterDelete: async (user) => inBackground(() => deleteAvatar(user.id)),
      },
    },
    rateLimit: {
      enabled: process.env.NODE_ENV === "production",
      storage: "database",
      window: 60,
      max: 100,
      customRules: {
        "/sign-in/email": { window: 60, max: 10 },
        "/sign-up/email": { window: 600, max: 10 },
        "/request-password-reset": { window: 600, max: 5 },
        "/reset-password": { window: 600, max: 10 },
        "/change-password": { window: 600, max: 10 },
        "/delete-user": { window: 600, max: 5 },
      },
    },
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        if (ctx.path === "/sign-up/email") {
          const parsed = signupSchema.safeParse(ctx.body);
          if (!parsed.success) throw new APIError("BAD_REQUEST", { message: parsed.error.issues[0]?.message });
          return { context: { ...ctx, body: { ...ctx.body, ...parsed.data } } };
        }
        if (ctx.path === "/sign-in/email") {
          if (!loginSchema.safeParse(ctx.body).success) {
            throw new APIError("BAD_REQUEST", { message: "Enter your email and password." });
          }
          await limitByEmail("sign-in", ctx.body, 20, 900);
        }
        if (ctx.path === "/request-password-reset") await limitByEmail("reset", ctx.body, 3, 3600);
      }),
    },
  });
}

let instance: ReturnType<typeof createAuth> | undefined;
/** Created on first use so that importing this file never needs secrets. */
export const auth = () => (instance ??= createAuth());
