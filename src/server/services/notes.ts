import "server-only";
import type { NoteInput } from "@/lib/validation/note";
import { db } from "@/server/db";
import { AppError, notFound } from "@/server/errors";
import { isMissingRow, isUniqueViolation } from "@/server/prisma-errors";

const PAGE = 200;

export async function listFolders(userId: string) {
  const rows = await db.noteFolder.findMany({ where: { userId }, orderBy: { name: "asc" }, include: { _count: { select: { notes: true } } } });
  return rows.map((f) => ({ id: f.id, name: f.name, notes: f._count.notes }));
}
export type Folder = Awaited<ReturnType<typeof listFolders>>[number];

/** folderId "none" means notes outside any folder. */
export async function listNotes(userId: string, filter: { folderId?: string; q?: string; tag?: string }) {
  const contains = filter.q && { contains: filter.q, mode: "insensitive" as const };
  const rows = await db.note.findMany({
    where: {
      userId,
      folderId: filter.folderId === "none" ? null : filter.folderId,
      tags: filter.tag ? { has: filter.tag } : undefined,
      OR: contains ? [{ title: contains }, { content: contains }, { tags: { has: filter.q!.toLowerCase() } }] : undefined,
    },
    orderBy: [{ pinned: "desc" }, { updatedAt: "desc" }],
    include: { folder: { select: { name: true } } },
    take: PAGE,
  });
  return rows.map((n) => ({
    id: n.id, title: n.title, excerpt: n.content.slice(0, 180), tags: n.tags, pinned: n.pinned, folder: n.folder?.name ?? null, updatedAt: n.updatedAt.toISOString(),
  }));
}
export type NoteListItem = Awaited<ReturnType<typeof listNotes>>[number];

export async function getNote(userId: string, id: string) {
  const n = await db.note.findUnique({ where: { id, userId } });
  if (!n) throw notFound("note");
  return { id: n.id, title: n.title, content: n.content, folderId: n.folderId, tags: n.tags, pinned: n.pinned };
}
export type Note = Awaited<ReturnType<typeof getNote>>;

async function assertFolder(userId: string, folderId: string | null) {
  if (folderId && !(await db.noteFolder.findUnique({ where: { id: folderId, userId }, select: { id: true } }))) throw notFound("folder");
}
export async function createNote(userId: string, input: NoteInput) {
  await assertFolder(userId, input.folderId);
  return { id: (await db.note.create({ data: { userId, ...input } })).id };
}
export async function updateNote(userId: string, id: string, input: Partial<NoteInput & { pinned: boolean }>) {
  await assertFolder(userId, input.folderId ?? null);
  try {
    await db.note.update({ where: { id, userId }, data: input });
  } catch (e) {
    if (isMissingRow(e)) throw notFound("note");
    throw e;
  }
  return { id };
}
export async function deleteNote(userId: string, id: string) {
  try {
    await db.note.delete({ where: { id, userId } });
  } catch (e) {
    if (isMissingRow(e)) throw notFound("note");
    throw e;
  }
  return { id };
}

async function named<T>(run: () => Promise<T>) {
  try {
    return await run();
  } catch (e) {
    if (isUniqueViolation(e)) throw new AppError("CONFLICT", "Check the highlighted fields.", { name: "You already have a folder with this name" });
    if (isMissingRow(e)) throw notFound("folder");
    throw e;
  }
}
export const createFolder = (userId: string, name: string) => named(async () => ({ id: (await db.noteFolder.create({ data: { userId, name } })).id }));
export const renameFolder = (userId: string, id: string, name: string) =>
  named(async () => ({ id: (await db.noteFolder.update({ where: { id, userId }, data: { name } })).id }));
/** The notes inside are kept, without a folder. */
export const deleteFolder = (userId: string, id: string) =>
  named(async () => {
    await db.$transaction([db.note.updateMany({ where: { folderId: id, userId }, data: { folderId: null } }), db.noteFolder.delete({ where: { id, userId } })]);
    return { id };
  });
