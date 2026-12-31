import "server-only";
import { notFound } from "next/navigation";
import { AppError } from "./errors";

/** Shows the 404 page when a record is missing or belongs to someone else. */
export async function orNotFound<T>(load: Promise<T>): Promise<T> {
  try {
    return await load;
  } catch (e) {
    if (e instanceof AppError && e.code === "NOT_FOUND") notFound();
    throw e;
  }
}
