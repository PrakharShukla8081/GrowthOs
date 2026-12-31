"use client";
import { Toaster as Sonner } from "sonner";

export const Toaster = () => (
  <Sonner
    position="top-center"
    toastOptions={{
      style: { background: "var(--surface)", color: "var(--foreground)", border: "1px solid var(--border)", fontFamily: "var(--font-sans)" },
    }}
  />
);
