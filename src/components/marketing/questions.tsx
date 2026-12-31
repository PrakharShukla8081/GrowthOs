import type { ReactNode } from "react";

export const Questions = ({ items }: { items: { q: string; a: ReactNode }[] }) => (
  <div className="max-w-3xl border-t">
    {items.map(({ q, a }) => (
      <details key={q} className="border-b">
        <summary className="cursor-pointer py-4 text-lg font-medium">{q}</summary>
        <p className="max-w-prose pb-5 text-muted-foreground">{a}</p>
      </details>
    ))}
  </div>
);
