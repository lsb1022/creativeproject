import { desc, inArray } from "drizzle-orm";
import Image from "next/image";
import { Badge, Empty, LinkButton, PageHead } from "@/components/ui";
import { db } from "@/db";
import { bookings } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { BOOKING_STATUS, fmtRange } from "@/lib/domain";

export default async function HarmonyList() {
  await requireUser("ADMIN");
  const list = await db.query.bookings.findMany({ where: inArray(bookings.status, ["HARMONY_REVIEW", "REVISION_PROPOSED"]), orderBy: desc(bookings.updatedAt), with: { campaign: true, wall: true } });
  return (
    <div>
      <PageHead title="어울림 심사" sub="채점표로 점수를 매기고, 낮으면 건물에 맞게 고친 시안을 함께 보내세요." />
      {list.length === 0 ? (
        <Empty title="심사할 광고가 없어요">새 신청이 들어오면 알림으로 알려드려요.</Empty>
      ) : (
        <ul className="space-y-3">
          {list.map((b) => (
            <li key={b.id} className="flex items-center gap-5 rounded-card bg-white p-4 max-sm:flex-wrap max-sm:gap-3">
              <div className="relative h-24 w-[68px] shrink-0 overflow-hidden rounded-lg bg-fill"><Image src={b.fileUrl} alt="" fill sizes="68px" className="object-cover" unoptimized={b.fileUrl.startsWith("/api/")} /></div>
              <div className="min-w-0 flex-1 max-sm:basis-[55%]">
                <div className="flex flex-wrap items-center gap-2"><b className="text-lg">{b.campaign.brand}</b><Badge tone={BOOKING_STATUS[b.status].tone}>{b.status === "REVISION_PROPOSED" ? "광고주 답변 대기" : "심사 필요"}</Badge></div>
                <p className="mt-1 text-sm text-sub">{b.wall.name}, {fmtRange(b.startDate, b.endDate)}, 예상 {b.estHarmony}점</p>
                {b.ownerNote && <p className="mt-1 text-sm text-[#c96a00]">건물주 요청: {b.ownerNote}</p>}
              </div>
              {b.status === "HARMONY_REVIEW" && <LinkButton href={`/admin/harmony/${b.id}`} size="sm" className="max-sm:w-full">심사하기</LinkButton>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
