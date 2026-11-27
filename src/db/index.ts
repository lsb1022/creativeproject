import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema";

const globalForDb = globalThis as unknown as { __wallitDb?: ReturnType<typeof create> };

function create() {
  const client = createClient({
    url: process.env.DATABASE_URL ?? "file:./storage/wallit.db",
    authToken: process.env.DATABASE_AUTH_TOKEN,
  });
  return drizzle(client, { schema });
}

export const db = globalForDb.__wallitDb ?? create();
if (process.env.NODE_ENV !== "production") globalForDb.__wallitDb = db;
export { schema };
