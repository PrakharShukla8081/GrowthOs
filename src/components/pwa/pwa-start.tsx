"use client";
import { useEffect } from "react";
import { refreshPush, startPwa } from "./pwa";

export function PwaStart() {
  useEffect(() => startPwa(), []);
  return null;
}
/** Rendered only for signed-in users. */
export function PushRefresh() {
  useEffect(() => void refreshPush().catch(() => undefined), []);
  return null;
}
