"use client";
import { api } from "@/lib/api";

/** Chrome, Edge and Android offer this event. Safari has no install prompt. */
type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };
let installEvent: InstallEvent | null = null;
const listeners = new Set<() => void>();
const changed = () => listeners.forEach((l) => l());

export function startPwa() {
  if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) void navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).catch(() => undefined);
  const onPrompt = (e: Event) => { e.preventDefault(); installEvent = e as InstallEvent; changed(); };
  const onInstalled = () => { installEvent = null; changed(); };
  window.addEventListener("beforeinstallprompt", onPrompt);
  window.addEventListener("appinstalled", onInstalled);
  return () => {
    window.removeEventListener("beforeinstallprompt", onPrompt);
    window.removeEventListener("appinstalled", onInstalled);
  };
}
export const subscribeInstall = (l: () => void) => { listeners.add(l); return () => void listeners.delete(l); };
const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
export const isInstalled = () => matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
export type InstallState = "installed" | "ready" | "ios" | "manual";
export const installState = (): InstallState => (isInstalled() ? "installed" : installEvent ? "ready" : isIos() ? "ios" : "manual");
export async function install() {
  await installEvent?.prompt();
  const choice = await installEvent?.userChoice;
  installEvent = null;
  changed();
  return choice?.outcome === "accepted";
}

// ---- push

export type PushState = "unsupported" | "needs-install" | "blocked" | "off" | "on";
export const pushSupported = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
/** Resolves only when a worker exists. In development none is registered. */
const registration = async () => (await navigator.serviceWorker.getRegistration()) ?? null;

export async function pushState(): Promise<PushState> {
  if (!pushSupported()) return isIos() && !isInstalled() ? "needs-install" : "unsupported";
  if (Notification.permission === "denied") return "blocked";
  const reg = await registration();
  if (!reg) return "unsupported";
  return (await reg.pushManager.getSubscription()) && Notification.permission === "granted" ? "on" : "off";
}
const toBytes = (base64url: string) => Uint8Array.from(atob(base64url.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

/** Must be called from a tap, because browsers only show the permission question then. */
export async function turnOnPush(publicKey: string): Promise<PushState> {
  if ((await Notification.requestPermission()) !== "granted") return Notification.permission === "denied" ? "blocked" : "off";
  const { pushManager } = await navigator.serviceWorker.ready;
  const old = await pushManager.getSubscription();
  const sub = old ?? (await pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toBytes(publicKey) }));
  await api("PUT", "/api/push/subscription", sub.toJSON());
  return "on";
}
/** Also used at logout, so the next person on this device gets no reminders meant for someone else. */
export async function turnOffPush() {
  if (!pushSupported()) return;
  const sub = await (await registration())?.pushManager.getSubscription();
  if (!sub) return;
  await api("DELETE", "/api/push/subscription", { endpoint: sub.endpoint }).catch(() => undefined);
  await sub.unsubscribe();
}
/** Browsers change these addresses now and then, so the server's copy is refreshed once per visit. */
export async function refreshPush() {
  if (!pushSupported() || Notification.permission !== "granted") return;
  const sub = await (await registration())?.pushManager.getSubscription();
  if (sub) await api("PUT", "/api/push/subscription", sub.toJSON());
}
