import { desc, ne } from "drizzle-orm";
import Image from "next/image";
import { Badge, Empty, LinkButton, PageHead } from "@/components/ui";
import { db } from "@/db";
import { walls } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { WALL_STATUS, wallConditions } from "@/lib/domain";

export default async function AdminWalls() {
  await requireUser("ADMIN");
  const list = await db.query.walls.findMany({ where: ne(walls.status, "DRAFT"), orderBy: desc(walls.createdAt), with: { owner: true } });
  const sorted = [...list].sort((a, b) => Number(b.status === "REVIEW") - Number(a.status === "REVIEW"));
  return (
    <div>
      <PageHead title="벽 검토" sub="조건을 확인하고 광고 구역을 잡아주세요." />
      {sorted.length === 0 ? (
        <Empty title="검토할 벽이 없어요">건물주가 벽을 등록하면 여기에 올라와요.</Empty>
      ) : (
        <ul className="space-y-3">
          {sorted.map((w) => (
            <li key={w.id} className="flex items-center gap-5 rounded-card bg-white p-4 max-md:flex-wrap max-md:items-start max-md:gap-3">
              <div className="relative h-24 w-36 shrink-0 max-sm:h-16 max-sm:w-24 overflow-hidden rounded-ctl"><Image src={w.photoUrl} alt="" fill sizes="144px" className="object-cover" unoptimized={w.photoUrl.startsWith("/api/")} /></div>
              <div className="min-w-0 flex-1 max-sm:basis-[55%]">
                <div className="flex flex-wrap items-center gap-2"><b className="text-lg">{w.name}</b><Badge tone={WALL_STATUS[w.status].tone}>{WALL_STATUS[w.status].label}</Badge></div>
                <p className="mt-1 text-sm text-sub">{w.owner.name}, {w.address}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">{wallConditions(w).map((k) => <Badge key={k.label} tone={k.ok ? "green" : "red"}>{k.label}</Badge>)}</div>
              </div>
              <LinkButton href={`/admin/walls/${w.id}`} kind={w.status === "REVIEW" ? "primary" : "ghost"} size="sm" className="max-sm:w-full">{w.status === "REVIEW" ? "검토하기" : "고치기"}</LinkButton>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
