"use client";

import { useState } from "react";
import { IconBank, IconBuilding, IconCard, IconPhone } from "./icons";

const METHODS = [
  { key: "토스페이", icon: <span className="size-5 rounded-full bg-[#0064ff]" /> },
  { key: "카카오페이", icon: <span className="size-5 rounded-md bg-[#fee500]" /> },
  { key: "카드", icon: <IconCard size={20} strokeWidth={1.7} /> },
  { key: "계좌이체", icon: <IconBank size={20} strokeWidth={1.7} /> },
  { key: "휴대폰", icon: <IconPhone size={20} strokeWidth={1.7} /> },
  { key: "법인카드", icon: <IconBuilding size={20} strokeWidth={1.7} /> },
];

/** logos: 결제 수단 이름별 공식 로고 파일 주소. 있으면 색 점 대신 그 파일을 쓴다 (public/pay 폴더). */
export function PayMethods({ logos = {} }: { logos?: Record<string, string> }) {
  const [sel, setSel] = useState(METHODS[0].key);
  return (
    <div>
      <h3 className="mb-2.5 text-[16px] font-bold">결제 수단</h3>
      <input type="hidden" name="method" value={sel} />
      <div className="grid grid-cols-3 gap-2">
        {METHODS.map((m) => (
          <button key={m.key} type="button" onClick={() => setSel(m.key)} className={`flex h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-[10px] text-[15px] max-sm:text-[13px] ${sel === m.key ? "bg-brand-weak font-bold text-brand-strong outline outline-[1.5px] -outline-offset-1 outline-[#b0c9f5]" : "border border-line bg-white font-medium text-body"}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {logos[m.key] ? <img src={logos[m.key]} alt="" className="h-5 w-auto" /> : m.icon}{m.key}
          </button>
        ))}
      </div>
    </div>
  );
}
