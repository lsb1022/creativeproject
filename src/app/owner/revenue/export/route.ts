import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { payouts } from "@/db/schema";
import { currentUser } from "@/lib/auth";

/** 수익 내역을 엑셀에서 열리는 CSV 로 내려준다 */
export async function GET() {
  const user = await currentUser();
  if (!user || user.role !== "OWNER") return new Response("로그인이 필요해요.", { status: 401 });
  const list = await db.query.payouts.findMany({ where: eq(payouts.ownerId, user.id), orderBy: desc(payouts.dueDate), with: { booking: { with: { wall: true, campaign: true } } } });
  const day = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const cell = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const STATUS = { PAID: "입금 완료", SCHEDULED: "입금 예정", CANCELLED: "취소" } as Record<string, string>;
  const rows = [["입금일", "상태", "광고", "벽", "광고 시작", "광고 끝", "금액(원)"], ...list.map((p) => [day(p.dueDate), STATUS[p.status] ?? p.status, p.booking.campaign.brand, p.booking.wall.name, day(p.booking.startDate), day(p.booking.endDate), p.amount])];
  const csv = "\uFEFF" + rows.map((r) => r.map(cell).join(",")).join("\r\n");
  return new Response(csv, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="wallit-revenue.csv"' } });
}
