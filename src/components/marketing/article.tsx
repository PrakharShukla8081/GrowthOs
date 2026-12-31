import type { ReactNode } from "react";

/** Shared layout for the text pages. */
export const Article = ({ title, intro, children }: { title: string; intro: string; children: ReactNode }) => (
  <article className="mx-auto max-w-6xl px-5 pb-20 pt-10 sm:pt-16">
    <h1 className="max-w-3xl text-4xl font-semibold sm:text-5xl">{title}</h1>
    <p className="mt-5 max-w-2xl text-lg text-muted-foreground">{intro}</p>
    <div className="mt-12">{children}</div>
  </article>
);
