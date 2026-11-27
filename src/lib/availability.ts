import "server-only";
import { and, gte, lte, notInArray } from "drizzle-orm";
import { db } from "@/db";
import { bookings } from "@/db/schema";

/** 건물당 광고는 하나다. 기간이 겹치는 신청이 이미 있는 벽을 찾는다. */
export async function busyWallIds(start: Date, end: Date) {
  const rows = await db
    .select({ wallId: bookings.wallId })
    .from(bookings)
    .where(and(notInArray(bookings.status, ["REJECTED", "CANCELLED", "ENDED"]), lte(bookings.startDate, end), gte(bookings.endDate, start)));
  return new Set(rows.map((r) => r.wallId));
}
