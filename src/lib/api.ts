import { reloadTo } from "./navigate";

export class ApiError extends Error {
  constructor(message: string, readonly fields: Record<string, string> = {}) {
    super(message);
  }
}

/** Browser-side call to our own API. Throws ApiError with a message that can be shown. */
export async function api<T = unknown>(method: string, path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      method,
      headers: body instanceof FormData || body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body instanceof FormData ? body : body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError("Couldn't reach GrowthOS. Check your connection and try again.");
  }
  const json = (await res.json().catch(() => null)) as {
    data?: T;
    error?: { message: string; fields?: Record<string, string> };
  } | null;
  if (!res.ok || !json) {
    if (res.status === 401) reloadTo("/login");
    throw new ApiError(json?.error?.message ?? "Something went wrong. Please try again.", json?.error?.fields);
  }
  return json.data as T;
}
