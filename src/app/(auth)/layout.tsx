import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/logo";
import { GrowthRings } from "@/components/marketing/growth-rings";
import { ThemeButton } from "@/components/theme/theme-button";

export const metadata: Metadata = { robots: { index: false, follow: true } };

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="flex flex-col px-5 py-4 sm:px-10">
        <header className="flex items-center justify-between">
          <Link href="/" aria-label="GrowthOS home" className="py-2"><Logo /></Link>
          <ThemeButton />
        </header>
        <main id="main" className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">{children}</main>
      </div>
      <div aria-hidden className="relative hidden overflow-hidden bg-primary-soft lg:block">
        <GrowthRings className="absolute left-1/2 top-1/2 w-[125%] max-w-none -translate-x-[45%] -translate-y-1/2" />
      </div>
    </div>
  );
}
