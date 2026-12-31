import "server-only";
import { env } from "@/server/env";

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export async function sendPasswordResetEmail(to: string, name: string, url: string) {
  const { RESEND_API_KEY, EMAIL_FROM } = env();
  if (!RESEND_API_KEY) {
    if (process.env.NODE_ENV === "production") {
      // Never log the link in production: anyone who reads it can take over the account.
      console.error("[email] RESEND_API_KEY is not set, so a password reset email was not sent.");
    } else {
      console.info(`\n[email] Password reset link (development only):\n${url}\n`);
    }
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: EMAIL_FROM,
      to: [to],
      subject: "Reset your GrowthOS password",
      text: `Hi ${name},\n\nUse this link to choose a new password. It works once and expires in 1 hour:\n${url}\n\nIf you didn't ask for this, you can ignore this email.`,
      html: `<p>Hi ${escapeHtml(name)},</p><p><a href="${escapeHtml(url)}">Choose a new password</a></p><p>The link works once and expires in 1 hour. If you didn't ask for this, you can ignore this email.</p>`,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) console.error(`[email] Resend refused the password reset email (HTTP ${res.status}).`);
}
