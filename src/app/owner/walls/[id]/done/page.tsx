import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Card, LinkButton, PageHead } from "@/components/ui";
import { WallPreview } from "@/components/WallPreview";
import { db } from "@/db";
import { walls } from "@/db/schema";
import { requireUser } from "@/lib/auth";

export default async function WallDone({ params }: PageProps<"/owner/walls/[id]/done">) {
  const user = await requireUser("OWNER");
  const { id } = await params;
  const w = await db.query.walls.findFirst({ where: eq(walls.id, id) });
  if (!w || w.ownerId !== user.id) notFound();
  return (
    <div>
      <PageHead title="등록했어요." sub="검토 결과는 알림으로 알려드려요." />
      <Card className="mx-auto flex w-[640px] flex-col max-lg:w-full">
        <WallPreview photoUrl={w.photoUrl} photoW={w.photoW} photoH={w.photoH} quad={w.adQuad} showZone className="!aspect-auto h-[320px] rounded-2xl max-lg:h-[56vw]" />
        <h2 className="mt-5 text-[22px] font-bold">검토 중이에요</h2>
        <p className="mt-1 text-[16px] text-sub2">1~2일 안에 끝나요. 끝나면 광고주에게 {w.name} 벽이 보여요.</p>
        <LinkButton href="/owner" block className="mt-5">내 벽으로</LinkButton>
      </Card>
    </div>
  );
}
