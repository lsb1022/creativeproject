import { desc, eq } from "drizzle-orm";
import Image from "next/image";
import Link from "next/link";
import { Card, Empty, PageHead } from "@/components/ui";
import { db } from "@/db";
import { payouts } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { fmtDate, fmtLong, fmtRange, SPLIT, won } from "@/lib/domain";

const FILTERS = [["", "전체"], ["scheduled", "입금 예정"], ["paid", "입금 완료"]] as const;

export default async function RevenuePage({ searchParams }: PageProps<"/owner/revenue">) {
  const user = await requireUser("OWNER");
  const f = String((await searchParams).f ?? "");
  const all = (await db.query.payouts.findMany({ where: eq(payouts.ownerId, user.id), orderBy: desc(payouts.dueDate), with: { booking: { with: { wall: true, campaign: true } } } })).filter((p) => p.status !== "CANCELLED");
  const paid = all.filter((p) => p.status === "PAID"), scheduled = all.filter((p) => p.status === "SCHEDULED");
  const sum = (l: typeof all) => l.reduce((a, p) => a + p.amount, 0);
  const next = [...scheduled].sort((a, b) => a.dueDate.getTime() - b.dueDate.getTime())[0];
  const list = f === "paid" ? paid : f === "scheduled" ? scheduled : all;

  // 가장 늦은 입금 달까지 여섯 달
  const ym = (d: Date) => d.getFullYear() * 12 + d.getMonth();
  const last = Math.max(ym(new Date()), ...all.map((p) => ym(p.dueDate)));
  const months = Array.from({ length: 6 }, (_, i) => last - 5 + i).map((m) => ({ m, paid: sum(paid.filter((p) => ym(p.dueDate) === m)), due: sum(scheduled.filter((p) => ym(p.dueDate) === m)) }));
  const top = Math.max(1, ...months.map((x) => x.paid + x.due));
  const groups = new Map<number, typeof all>();
  for (const p of list) groups.set(ym(p.dueDate), [...(groups.get(ym(p.dueDate)) ?? []), p]);
  const sample = all[0]?.booking;

  return (
    <div>
      <PageHead title="수익" sub="벽을 빌려주고 받은 돈이에요. 광고가 끝나고 철거를 확인한 뒤 등록한 계좌로 들어와요." />
      <div className="flex items-start gap-6 max-lg:flex-col max-lg:items-stretch">
        <div className="flex min-w-0 flex-1 flex-col gap-6">
          <Card className="flex h-[176px] items-center justify-between gap-6 !px-7 max-sm:h-auto max-sm:flex-col max-sm:items-start max-sm:!px-4">
            <div>
              <p className="text-[16px] text-sub">지금까지 받은 돈</p>
              <p className="mt-1 text-[40px] font-bold leading-tight max-sm:text-[32px]">{won(sum(paid))}</p>
              <p className="mt-1 text-[15px] text-body">광고 {paid.length}건 입금 완료<span className="mx-2 text-line">|</span>{scheduled.length}건 입금 예정</p>
            </div>
            <div className="flex h-[120px] items-end gap-3.5 max-sm:w-full max-sm:justify-between">
              {months.map((x) => (
                <div key={x.m} className="flex h-full w-7 flex-col items-center justify-end gap-2">
                  <span className={`w-full rounded-t-md rounded-b-sm ${x.due ? "bg-[#c9e2ff]" : x.paid ? "bg-brand" : "bg-fill"}`} style={{ height: Math.max(4, ((x.paid + x.due) / top) * 92) }} />
                  <span className={`text-[13px] ${x.due ? "font-bold text-brand-strong" : "text-mute"}`}>{(x.m % 12) + 1}월</span>
                </div>
              ))}
            </div>
          </Card>
          <Card className="!px-7 max-sm:!px-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="whitespace-nowrap text-[20px] font-bold">입금 내역</h2>
              <div className="flex gap-2">
                {FILTERS.map(([k, l]) => <Link key={k} href={k ? `?f=${k}` : "?"} scroll={false} className={`grid h-[34px] place-items-center whitespace-nowrap rounded-full px-3.5 text-[14px] font-medium ${f === k ? "bg-ink font-bold text-white" : "bg-fill text-body"}`}>{l}</Link>)}
              </div>
            </div>
            {list.length === 0 ? (
              <p className="py-12 text-center text-[16px] text-mute">아직 입금 내역이 없어요.</p>
            ) : (
              [...groups.entries()].map(([m, items]) => (
                <div key={m}>
                  <p className="mt-5 text-[14px] text-sub">{(m % 12) + 1}월</p>
                  {items.map((p) => (
                    <div key={p.id} className="flex items-center gap-4 py-3.5">
                      <span className="relative size-12 shrink-0 overflow-hidden rounded-xl bg-fill"><Image src={p.booking.wall.photoUrl} alt="" fill sizes="48px" className="object-cover" /></span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[17px] font-bold">{p.booking.campaign.brand}</p>
                        <p className="truncate text-[14px] text-sub">{p.booking.wall.name}&nbsp;&nbsp;&nbsp;{fmtRange(p.booking.startDate, p.booking.endDate)}</p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1">
                        <b className="text-[18px] max-sm:text-[16px]">+{won(p.amount)}</b>
                        {p.status === "PAID" ? <span className="text-[14px] text-mute">{fmtDate(p.dueDate)} 입금</span> : <span className="rounded-lg bg-brand-weak px-2.5 py-1 text-[13px] font-bold text-brand-strong">{fmtDate(p.dueDate)} 입금 예정</span>}
                      </div>
                    </div>
                  ))}
                </div>
              ))
            )}
          </Card>
        </div>
        <div className="flex w-[432px] shrink-0 flex-col gap-6 max-lg:w-full">
          <Card className="!px-7 max-sm:!px-4">
            <p className="text-[16px] text-sub">다음 입금</p>
            {next ? (
              <>
                <p className="mt-1 text-[30px] font-bold">{won(next.amount)}</p>
                <p className="mt-0.5 text-[15px] font-medium text-brand-strong">{fmtLong(next.dueDate)} 들어와요</p>
              </>
            ) : (
              <p className="mt-1 text-[22px] font-bold text-mute">예정된 입금이 없어요</p>
            )}
            <div className="mt-5 flex items-center gap-3 border-t border-line pt-5">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-fill text-[15px] font-bold text-body">₩</span>
              <div className="min-w-0">
                <p className="truncate text-[16px] font-bold">{user.bankAccount ?? "계좌 등록 전"}</p>
                <p className="text-[13px] text-sub">예금주 {user.name}</p>
              </div>
            </div>
          </Card>
          <Card className="!px-7 max-sm:!px-4">
            <h2 className="text-[17px] font-bold">광고 1건 정산 기준</h2>
            <dl className="mt-3 flex flex-col gap-3 text-[15px]">
              <div className="flex justify-between"><dt className="text-sub">이용료</dt><dd className="font-bold">광고비의 {SPLIT.space * 100}%{sample ? ` (${won(sample.spaceFee)})` : ""}</dd></div>
              <div className="flex justify-between"><dt className="text-sub">수수료</dt><dd className="font-bold">광고주 부담</dd></div>
              <div className="flex justify-between"><dt className="text-sub">설치와 철거</dt><dd className="font-bold">등록 업체, 광고주 부담</dd></div>
            </dl>
            <p className="mt-3 text-[13px] text-sub2">철거를 확인한 뒤 7일 안에 들어와요.</p>
          </Card>
          <Card className="flex items-center justify-between gap-4">
            <div>
              <p className="text-[16px] font-bold">수익 내역 받기</p>
              <p className="text-[13px] text-sub">소득 신고할 때 쓸 수 있어요</p>
            </div>
            <a href="/owner/revenue/export" className="grid h-10 shrink-0 place-items-center rounded-[10px] bg-brand-weak px-4 text-[15px] font-bold text-brand-strong">받기</a>
          </Card>
        </div>
      </div>
      {all.length === 0 && <div className="mt-6"><Empty>광고가 끝나면 여기에 입금 내역이 쌓여요.</Empty></div>}
    </div>
  );
}
