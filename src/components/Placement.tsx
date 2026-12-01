"use client";

import { useState } from "react";
import type { Pt } from "@/lib/geometry";
import { FrontView } from "./FrontView";
import { IconHand } from "./icons";
import { WallPreview } from "./WallPreview";

type Props = { photoUrl: string; photoW: number; photoH: number; quad: Pt[]; zoneWidthM: number | null; zoneHeightM: number | null; adUrl: string; fracW: number; fracH: number; label: string; className?: string; renderUrl?: string | null };

const tab = (on: boolean) => `grid h-11 w-[88px] place-items-center rounded-[10px] text-[17px] font-bold ${on ? "bg-ink text-white" : "text-sub"}`;

/** 광고 자리 고르기. 사진 보기와 정면 보기가 같은 자리를 함께 쓰고, 어느 쪽에서든 끌어서 옮길 수 있다. */
export function Placement({ photoUrl, photoW, photoH, quad, zoneWidthM, zoneHeightM, adUrl, fracW, fracH, label, className, renderUrl }: Props) {
  const [front, setFront] = useState(false);
  // 걸린 모습 사진이 있으면 그것부터, 없으면 빌릴 자리만 보여준다. 자리를 옮기려 할 때만 광고를 얹어 끌 수 있는 화면으로 바꾼다
  const [adjust, setAdjust] = useState(false);
  const [pos, setPos] = useState<[number, number]>([0.5, 0.5]);
  const canFront = Boolean(zoneWidthM && zoneHeightM);
  // 가운데(추천 자리)에서 얼마나, 어느 쪽으로 옮겼는지
  const moved = Math.abs(pos[0] - 0.5) > 0.08 || Math.abs(pos[1] - 0.5) > 0.08;
  const where = [pos[0] < 0.42 ? "왼쪽" : pos[0] > 0.58 ? "오른쪽" : "", pos[1] < 0.42 ? "위" : pos[1] > 0.58 ? "아래" : ""].filter(Boolean).join(" ") || "가운데";
  const overlay = (
    <>
      <div className="absolute left-4 top-4 flex gap-1 rounded-[14px] bg-white p-[5px] shadow-[0_2px_10px_rgba(0,0,0,0.12)]">
        <button type="button" onClick={() => setFront(false)} className={tab(!front)}>사진</button>
        {canFront && <button type="button" onClick={() => { setFront(true); setAdjust(true); }} className={tab(front)}>정면</button>}
      </div>
      {moved && (
        <div className="absolute right-4 top-4 flex h-[54px] items-center gap-3 rounded-[14px] bg-white pl-4 pr-2 shadow-[0_2px_10px_rgba(0,0,0,0.12)]">
          <span className="text-[15px] font-bold">{where}로 옮긴 자리</span>
          <button type="button" onClick={() => { setPos([0.5, 0.5]); setAdjust(false); setFront(false); }} className="h-10 rounded-[10px] bg-brand-weak px-3 text-[14px] font-bold text-brand-strong">추천 자리로 되돌리기</button>
        </div>
      )}
      {adjust ? (
        <span className="pointer-events-none absolute bottom-[26px] left-1/2 flex h-[38px] w-[260px] -translate-x-1/2 items-center justify-center gap-2 rounded-full bg-white text-[15px] font-bold shadow-[0_2px_10px_rgba(0,0,0,0.12)]"><IconHand size={18} />끌어서 자리 옮기기</span>
      ) : (
        <button type="button" onClick={() => setAdjust(true)} className="absolute bottom-[26px] left-1/2 flex h-11 -translate-x-1/2 items-center justify-center gap-2 rounded-full bg-white px-5 text-[15px] font-bold shadow-[0_2px_10px_rgba(0,0,0,0.16)] hover:bg-bg"><IconHand size={18} />자리 옮기기</button>
      )}
      <input type="hidden" name="posU" value={pos[0].toFixed(3)} />
      <input type="hidden" name="posV" value={pos[1].toFixed(3)} />
    </>
  );
  return front && canFront ? (
    <FrontView photoUrl={photoUrl} photoW={photoW} photoH={photoH} quad={quad} zoneWidthM={zoneWidthM!} zoneHeightM={zoneHeightM!} adUrl={adUrl} fracW={fracW} fracH={fracH} posU={pos[0]} posV={pos[1]} movable onChange={setPos} className={className}>{overlay}</FrontView>
  ) : !adjust ? (
    <WallPreview photoUrl={photoUrl} photoW={photoW} photoH={photoH} quad={quad} renderUrl={renderUrl} showZone={!renderUrl} fracW={fracW} fracH={fracH} className={`!aspect-auto ${className ?? ""}`}>{overlay}</WallPreview>
  ) : (
    <WallPreview photoUrl={photoUrl} photoW={photoW} photoH={photoH} quad={quad} adUrl={adUrl} fracW={fracW} fracH={fracH} outline movable label={label} value={pos} onChange={setPos} className={`!aspect-auto ${className ?? ""}`}>{overlay}</WallPreview>
  );
}
