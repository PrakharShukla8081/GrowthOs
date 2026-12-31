import Link from "next/link";
import { notFound } from "next/navigation";
import { Article } from "@/components/marketing/article";
import { Button } from "@/components/ui/button";
import { GUIDES } from "@/lib/guides";
import { pageMeta } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };
const find = async (params: Props["params"]) => {
  const { slug } = await params;
  return GUIDES.find((g) => g.slug === slug);
};

export const dynamicParams = false;
export const generateStaticParams = () => GUIDES.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props) {
  const g = await find(params);
  return g ? pageMeta({ title: g.title, description: g.summary, path: `/guides/${g.slug}` }) : {};
}

export default async function GuidePage({ params }: Props) {
  const guide = await find(params);
  if (!guide) notFound();
  return (
    <Article title={guide.title} intro={guide.summary}>
      <div className="max-w-prose space-y-10 text-lg leading-relaxed">
        {guide.sections.map((s, i) => (
          <section key={s.heading ?? i} className="space-y-4">
            {s.heading && <h2 className="text-2xl font-semibold">{s.heading}</h2>}
            {s.table && (
              <table className="w-full text-left text-base">
                <thead><tr className="border-b">{s.table.head.map((h) => <th key={h} scope="col" className="py-2 pr-3 font-medium last:pr-0 last:text-right">{h}</th>)}</tr></thead>
                <tbody>{s.table.rows.map((r) => <tr key={r[0]} className="border-b">{r.map((c) => <td key={c} className="py-2.5 pr-3 tabular-nums last:pr-0 last:text-right">{c.replace(" g", "\u00a0g")}</td>)}</tr>)}</tbody>
              </table>
            )}
            {s.text?.map((t) => <p key={t}>{t}</p>)}
            {s.list && <ul className="list-disc space-y-2 pl-6 marker:text-primary">{s.list.map((l) => <li key={l}>{l}</li>)}</ul>}
          </section>
        ))}
        <div className="rounded-card bg-primary-soft p-6">
          <p className="font-medium">Want a place to keep track of it?</p>
          <Button asChild className="mt-4"><Link href="/signup">Create a free account</Link></Button>
        </div>
      </div>
      <nav aria-label="More guides" className="mt-16 border-t pt-8">
        <h2 className="text-xl font-semibold">More guides</h2>
        <ul className="mt-3">
          {GUIDES.filter((g) => g !== guide).map((g) => (
            <li key={g.slug}><Link href={`/guides/${g.slug}`} className="inline-block py-2 font-medium text-primary underline underline-offset-4">{g.title}</Link></li>
          ))}
        </ul>
      </nav>
    </Article>
  );
}
