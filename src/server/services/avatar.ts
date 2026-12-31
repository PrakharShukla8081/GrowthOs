import "server-only";
import { createHash } from "node:crypto";
import { db } from "@/server/db";
import { env } from "@/server/env";
import { AppError } from "@/server/errors";
import { sniffImage } from "@/server/image";

export const MAX_AVATAR_BYTES = 2 * 1024 * 1024;


function config() {
  const e = env();
  if (!e.CLOUDINARY_CLOUD_NAME || !e.CLOUDINARY_API_KEY || !e.CLOUDINARY_API_SECRET) return null;
  return { cloud: e.CLOUDINARY_CLOUD_NAME, key: e.CLOUDINARY_API_KEY, secret: e.CLOUDINARY_API_SECRET };
}
export const avatarUploadEnabled = () => config() !== null;

async function call(action: "upload" | "destroy", params: Record<string, string>, file?: Blob) {
  const c = config();
  if (!c) throw new AppError("UNAVAILABLE", "Photo upload isn't set up on this server yet.");
  const signed: Record<string, string> = { ...params, timestamp: String(Math.floor(Date.now() / 1000)) };
  const toSign = Object.keys(signed).sort().map((k) => `${k}=${signed[k]}`).join("&");
  const form = new FormData();
  for (const [k, v] of Object.entries(signed)) form.set(k, v);
  form.set("api_key", c.key);
  form.set("signature", createHash("sha1").update(toSign + c.secret).digest("hex"));
  if (file) form.set("file", file);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${c.cloud}/image/${action}`, {
    method: "POST",
    body: form,
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) {
    console.error(`[avatar] Cloudinary ${action} failed (HTTP ${res.status}).`);
    throw new AppError("UNAVAILABLE", "The photo service didn't respond. Please try again.");
  }
  return (await res.json()) as { secure_url?: string };
}

/** One image per user: the storage id is made from the session user, never from input. */
const publicId = (userId: string) => `growthos/avatars/${userId}`;

export async function saveAvatar(userId: string, file: File) {
  if (file.size > MAX_AVATAR_BYTES) throw new AppError("INVALID", "Choose a photo smaller than 2 MB.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = sniffImage(bytes);
  if (!type) throw new AppError("INVALID", "Choose a JPG, PNG or WebP photo.");
  // Re-encoding to a small square also drops location data from phone photos.
  const { secure_url } = await call(
    "upload",
    { public_id: publicId(userId), overwrite: "true", invalidate: "true", transformation: "c_fill,g_face,w_400,h_400,f_jpg" },
    new Blob([bytes], { type: `image/${type}` }),
  );
  if (!secure_url) throw new AppError("UNAVAILABLE", "The photo service didn't respond. Please try again.");
  await db.user.update({ where: { id: userId }, data: { image: secure_url } });
  return { image: secure_url };
}

export async function deleteAvatar(userId: string) {
  if (!config()) return;
  await call("destroy", { public_id: publicId(userId), invalidate: "true" });
}

export async function removeAvatar(userId: string) {
  await deleteAvatar(userId);
  await db.user.update({ where: { id: userId }, data: { image: null } });
  return { image: null };
}
