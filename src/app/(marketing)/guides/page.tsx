import Link from "next/link";
import { Article } from "@/components/marketing/article";
import { GUIDES } from "@/lib/guides";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({ title: "Guides", description: "Short, practical guides on keeping habits, counting calories in Indian home food and finishing a 30-day challenge.", path: "/guides" });

export default function GuidesPage() {
  return (
    <Article title="Guides" intro="Short and practical. Useful even if you never open an account.">
      <ul className="border-t">
        {GUIDES.map((g) => (
          <li key={g.slug} className="border-b">
            <Link href={`/guides/${g.slug}`} className="group block py-7">
              <h2 className="max-w-2xl text-2xl font-semibold underline-offset-4 group-hover:underline sm:text-3xl">{g.title}</h2>
              <p className="mt-2 max-w-prose text-lg text-muted-foreground">{g.summary}</p>
            </Link>
          </li>
        ))}
      </ul>
    </Article>
  );
}
