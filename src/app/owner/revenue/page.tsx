import { desc, eq } from "drizzle-orm";
import { Badge, Card, Empty, PageHead, Stat } from "@/components/ui";
import { db } from "@/db";
import { payouts } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { fmtDate, won } from "@/lib/domain";

export default async function RevenuePage() {
  const user = await requireUser("OWNER");
  const list = await db.query.payouts.findMany({ where: eq(payouts.ownerId, user.id), orderBy: desc(payouts.dueDate), with: { booking: { with: { wall: true, campaign: true } } } });
  const sum = (s: string) => list.filter((p) => p.status === s).reduce((a, p) => a + p.amount, 0);
  return (
    <div className="mx-auto max-w-[880px]">
      <PageHead title="수익" back="/owner" />
      <div className="mb-6 flex gap-3 max-sm:flex-col">
        <Stat label="받은 돈" value={won(sum("PAID"))} />
        <Stat label="받을 돈" value={won(sum("SCHEDULED"))} />
        <Stat label="정산 계좌" value={user.bankAccount ?? "등록 전"} />
      </div>
      {list.length === 0 ? (
        <Empty>아직 정산 내역이 없어요.</Empty>
      ) : (
        <Card className="divide-y divide-line !py-2">
          {list.map((p) => (
            <div key={p.id} className="flex items-center justify-between gap-4 py-4 text-[15px] max-md:flex-col max-md:items-start max-md:gap-2">
              <span><b>{p.booking.campaign.brand}</b><span className="ml-3 text-sub">{p.booking.wall.name}</span></span>
              <span className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <span className="text-sm text-mute">{fmtDate(p.dueDate)} {p.status === "PAID" ? "입금" : "입금 예정"}</span>
                <b>{won(p.amount)}</b>
                <Badge tone={p.status === "PAID" ? "green" : p.status === "CANCELLED" ? "grey" : "blue"}>{p.status === "PAID" ? "입금 완료" : p.status === "CANCELLED" ? "취소" : "예정"}</Badge>
              </span>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
