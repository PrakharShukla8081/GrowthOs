import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { PwaStart } from "@/components/pwa/pwa-start";
import { Toaster } from "@/components/toaster";
import { SITE, appUrl } from "@/lib/site";
import { DEFAULT_THEME, THEME_SCRIPT } from "@/lib/theme";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl()),
  title: { default: `${SITE.name}: ${SITE.tagline}`, template: `%s | ${SITE.name}` },
  description: SITE.description,
  appleWebApp: { capable: true, title: SITE.name, statusBarStyle: "default" },
};
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f3f5f6" },
    { media: "(prefers-color-scheme: dark)", color: "#0e1214" },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // The theme script edits these attributes before React loads.
    <html lang="en" data-accent={DEFAULT_THEME.accent} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-dvh antialiased">
        <a href="#main" className="sr-only z-60 rounded-control bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
          Skip to content
        </a>
        {children}
        <Toaster />
        <PwaStart />
      </body>
    </html>
  );
}
