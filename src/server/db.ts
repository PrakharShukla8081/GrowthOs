import "server-only";
import net from "node:net";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { env } from "@/server/env";

// Far-away databases need longer than Node's default quarter of a second per address.
net.setDefaultAutoSelectFamilyAttemptTimeout(10_000);

const globalForDb = globalThis as unknown as { growthosDb?: PrismaClient };

function create() {
  return new PrismaClient({ adapter: new PrismaPg({ connectionString: env().DATABASE_URL, max: 5 }), transactionOptions: { maxWait: 15_000, timeout: 20_000 } });
}

/** One client per process. Kept on globalThis so dev reloads do not open new pools. */
function client() {
  return (globalForDb.growthosDb ??= create());
}

// Connects on first query rather than on import, so builds need no database.
export const db = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const real = client();
    const value = Reflect.get(real, prop) as unknown;
    return typeof value === "function" ? value.bind(real) : value;
  },
  has: (_target, prop) => Reflect.has(client(), prop),
});
