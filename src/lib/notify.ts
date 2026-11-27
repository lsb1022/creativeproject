import "server-only";
import { db } from "@/db";
import { notifications } from "@/db/schema";

export async function notify(userId: string, text: string, href: string) {
  await db.insert(notifications).values({ userId, text, href });
}
