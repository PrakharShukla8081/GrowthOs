import { BookOpen, Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { FolderActions, NewFolder, PinButton } from "@/components/notes/folder-actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LinkTabs } from "@/components/ui/link-tabs";
import { EmptyState, PageHeader } from "@/components/ui/states";
import { formatLocalDate, todayIn } from "@/lib/dates";
import { getClock } from "@/server/services/activity";
import { listFolders, listNotes } from "@/server/services/notes";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Notes" };
const one = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim().slice(0, 200) : undefined);

export default async function NotesPage({ searchParams }: PageProps<"/app/notes">) {
  const user = await requireUser();
  const query = await searchParams;
  const filter = { folderId: one(query.folder), q: one(query.q), tag: one(query.tag)?.toLowerCase() };
  const [notes, folders, { timezone }] = await Promise.all([listNotes(user.id, filter), listFolders(user.id), getClock(user.id)]);
  const folder = folders.find((f) => f.id === filter.folderId);
  const filtered = Boolean(filter.folderId || filter.q || filter.tag);
  const href = (params: Record<string, string | undefined>) => {
    const s = new URLSearchParams(Object.entries(params).filter((e): e is [string, string] => Boolean(e[1])));
    return `/app/notes${s.size ? `?${s}` : ""}`;
  };
  return (
    <>
      <PageHeader title="Notes" description="A private place to write." action={<Button asChild><Link href={folder ? `/app/notes/new?folder=${folder.id}` : "/app/notes/new"}>New note</Link></Button>} />
      <div className="mb-4 flex flex-wrap gap-2">
        <form action="/app/notes" role="search" className="flex min-w-0 flex-1 basis-64 gap-2">
          {folder && <input type="hidden" name="folder" value={folder.id} />}
          <Input type="search" name="q" aria-label={folder ? `Search in ${folder.name}` : "Search notes"} placeholder={folder ? `Search in ${folder.name}` : "Search notes"} defaultValue={filter.q} />
          <Button type="submit" variant="outline" size="icon" aria-label="Search"><Search aria-hidden /></Button>
        </form>
        <NewFolder />
      </div>
      {folders.length > 0 && (
        <LinkTabs label="Folders" tabs={[
          { href: href({ q: filter.q }), label: "All notes", active: !filter.folderId },
          ...folders.map((f) => ({ href: href({ folder: f.id, q: filter.q }), label: `${f.name} (${f.notes})`, active: f.id === filter.folderId })),
          { href: href({ folder: "none", q: filter.q }), label: "No folder", active: filter.folderId === "none" },
        ]} />
      )}
      {folder && <div className="mb-5"><FolderActions key={folder.name} folder={folder} /></div>}
      {(filter.q || filter.tag) && (
        <p className="mb-4 text-sm text-muted-foreground">
          {notes.length} found{filter.q && ` for "${filter.q}"`}{filter.tag && ` with the tag ${filter.tag}`}. <Link href={href({ folder: filter.folderId })} className="font-medium text-primary underline underline-offset-4">Clear</Link>
        </p>
      )}
      {notes.length === 0 ? (
        filtered ? !(filter.q || filter.tag) && <p className="text-muted-foreground">No notes in here yet.</p> : (
          <EmptyState icon={BookOpen} title="No notes yet" action={<Button asChild><Link href="/app/notes/new">Write a note</Link></Button>}><p>Keep a journal, collect ideas or write down what you learned today.</p></EmptyState>
        )
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {notes.map((n) => (
            <li key={n.id} className="flex flex-col rounded-card border bg-surface p-5 shadow-card">
              <div className="flex items-start gap-2">
                <h2 className="min-w-0 flex-1 break-words text-lg font-semibold"><Link href={`/app/notes/${n.id}`} className="underline-offset-4 hover:underline">{n.title}</Link></h2>
                <div className="-mr-2 -mt-2"><PinButton id={n.id} title={n.title} pinned={n.pinned} /></div>
              </div>
              {n.excerpt && <p className="mt-1 line-clamp-3 break-words text-sm text-muted-foreground">{n.excerpt}</p>}
              <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-4 text-sm text-muted-foreground">
                <span className="mr-1">{n.pinned && "Pinned, "}{formatLocalDate(todayIn(timezone, new Date(n.updatedAt)))}</span>
                {n.folder && <Badge>{n.folder}</Badge>}
                {n.tags.map((t) => <Link key={t} href={href({ folder: filter.folderId, tag: t })} className="rounded-md bg-primary-soft px-2 py-1 text-xs font-medium text-primary">#{t}</Link>)}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
