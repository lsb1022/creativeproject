import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { IconCheck, IconChevronLeft } from "./icons";

/* 피그마의 공통 요소를 수치 그대로 옮긴 것이다. 크기와 여백은 피그마 값이다. */
export type Tone = "blue" | "teal" | "green" | "red" | "grey" | "orange" | "solid" | "solidRed";
const cx = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(" ");

const BTN = {
  base: "inline-flex shrink-0 items-center justify-center gap-2.5 transition-colors disabled:pointer-events-none disabled:opacity-40",
  size: {
    md: "h-[52px] rounded-xl px-4 text-[16px] font-medium",
    lg: "h-[60px] rounded-[14px] px-5 text-[18px] font-bold",
    xl: "h-[72px] rounded-2xl text-[21px] font-bold max-lg:h-[60px] max-lg:text-[18px]",
    sm: "h-10 rounded-[10px] px-4 text-[15px] font-bold",
  },
  kind: {
    primary: "bg-brand text-white hover:bg-brand-strong",
    weak: "bg-brand-weak text-brand-strong hover:bg-[#d6e9ff]",
    ghost: "bg-fill text-ink hover:bg-line",
    danger: "bg-danger-weak text-danger hover:bg-[#ffdfe1]",
    dark: "bg-ink text-white hover:bg-body",
  },
};
type BtnStyle = { kind?: keyof typeof BTN.kind; size?: keyof typeof BTN.size; block?: boolean };
const btnClass = ({ kind = "primary", size = "md", block }: BtnStyle, extra?: string) => cx(BTN.base, BTN.size[size], BTN.kind[kind], block && "w-full", extra);

export function Button({ kind, size, block, className, ...p }: BtnStyle & ComponentProps<"button">) {
  return <button className={btnClass({ kind, size, block }, className)} {...p} />;
}
export function LinkButton({ kind, size, block, className, ...p }: BtnStyle & ComponentProps<typeof Link>) {
  return <Link className={btnClass({ kind, size, block }, className)} {...p} />;
}

export function Card({ className, ...p }: ComponentProps<"div">) {
  return <div className={cx("rounded-3xl bg-white p-6 max-sm:p-4", className)} {...p} />;
}

const BADGE: Record<Tone, string> = {
  blue: "bg-brand-weak text-brand-strong",
  teal: "bg-[#edf8f8] text-[#0c8585]",
  green: "bg-[#f0faf6] text-[#029359]",
  red: "bg-danger-weak text-danger",
  grey: "bg-fill text-sub",
  orange: "bg-warn-weak text-[#c96a00]",
  solid: "bg-brand text-white",
  solidRed: "bg-danger text-white",
};
export function Badge({ tone = "grey", children }: { tone?: Tone; children: ReactNode }) {
  return <span className={cx("inline-flex h-[34px] shrink-0 items-center whitespace-nowrap rounded-xl px-2.5 text-[13px] font-bold", BADGE[tone])}>{children}</span>;
}

/** 숫자 타일. 피그마의 카드 안 통계 칸 (라벨 위, 값 아래). */
export function Stat({ label, value, tall }: { label: string; value: ReactNode; tall?: boolean }) {
  return (
    <div className={cx("min-w-0 flex-1 rounded-xl bg-bg px-3 max-sm:px-2.5", tall ? "py-4" : "py-3")}>
      <div className={cx("text-sub", tall ? "text-[14px] font-medium" : "text-[13px]")}>{label}</div>
      <div className="mt-0.5 truncate text-[20px] font-bold text-ink max-lg:text-[17px] max-sm:text-[16px]">{value}</div>
    </div>
  );
}

/** 화면 제목. back 이 있으면 단계 화면용(뒤로 버튼, 오른쪽 단계 표시), 없으면 기본형이다. */
export function PageHead({ title, sub, back, right }: { title: ReactNode; sub?: string; back?: string; right?: ReactNode }) {
  if (!back) {
    return (
      <div className="mb-8 flex items-end justify-between gap-6 max-lg:mb-5">
        <div>
          <h1 className="text-[30px] font-bold text-ink max-lg:text-[24px]">{title}</h1>
          {sub && <p className="mt-2 text-[17px] text-sub2 max-lg:text-[15px] max-lg:leading-snug">{sub}</p>}
        </div>
        {right}
      </div>
    );
  }
  return (
    <div className="mb-8 flex min-h-[116px] items-center justify-between gap-10 max-lg:mb-5 max-lg:min-h-0 max-lg:flex-col-reverse max-lg:items-start max-lg:gap-4">
      <div>
        <div className="flex items-center gap-3">
          <Link href={back} aria-label="뒤로" className="grid size-10 place-items-center rounded-full bg-fill text-body hover:bg-line"><IconChevronLeft size={20} /></Link>
          <h1 className="text-[30px] font-bold text-ink max-lg:text-[24px]">{title}</h1>
        </div>
        {sub && <p className="mt-1.5 pl-[52px] text-[17px] text-sub2 max-lg:mt-2 max-lg:pl-0 max-lg:text-[15px] max-lg:leading-snug">{sub}</p>}
      </div>
      {right}
    </div>
  );
}

export function Stepper({ steps, current }: { steps: readonly string[]; current: number }) {
  return (
    <ol className="flex shrink-0 items-center gap-2.5 rounded-full border border-line bg-white px-5 py-3 max-lg:gap-1.5 max-lg:px-3 max-lg:py-2">
      {steps.map((s, i) => (
        <li key={s} className="flex items-center gap-2.5 max-lg:gap-1.5">
          <span className="flex items-center gap-2">
            <span className={cx("grid size-6 place-items-center rounded-full text-[13px] font-bold", i < current ? "bg-brand-weak text-brand" : i === current ? "bg-brand text-white" : "bg-fill text-mute")}>
              {i < current ? <IconCheck size={14} strokeWidth={2.6} /> : i + 1}
            </span>
            <span className={cx("whitespace-nowrap text-[15px]", i !== current && "max-lg:hidden", i === current ? "font-bold text-ink" : i < current ? "font-medium text-sub" : "font-medium text-mute")}>{s}</span>
          </span>
          {i < steps.length - 1 && <span className={cx("h-0.5 w-5 rounded-full max-lg:w-3", i < current ? "bg-brand" : "bg-line")} />}
        </li>
      ))}
    </ol>
  );
}

export function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2 text-[15px]">
      <span className="text-sub2">{label}</span>
      <span className="text-right font-medium text-ink">{children}</span>
    </div>
  );
}

/** 비어 있는 상태. 무엇이 없는지(title)와 다음에 무엇을 하면 되는지(children, action)를 알려준다. */
export function Empty({ title, children, action, icon, className }: { title?: string; children?: ReactNode; action?: ReactNode; icon?: ReactNode; className?: string }) {
  return (
    <div className={cx("flex flex-col items-center justify-center rounded-3xl bg-white px-6 py-14 text-center", className)}>
      <span className="grid size-16 place-items-center rounded-full bg-bg text-mute">
        {icon ?? <svg width="28" height="28" viewBox="0 0 28 28" fill="none"><rect x="4.5" y="6.5" width="19" height="16" rx="3.5" stroke="currentColor" strokeWidth="1.8" /><path d="M4.5 15h5.2l1.3 2.5h6l1.3-2.5h5.2" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /></svg>}
      </span>
      {title && <p className="mt-4 text-[18px] font-bold text-ink">{title}</p>}
      {children && <p className={cx("max-w-[420px] text-[15px] leading-snug text-sub2", title ? "mt-1.5" : "mt-4 text-[16px] font-medium text-sub")}>{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Notice({ tone = "blue", children }: { tone?: Tone; children: ReactNode }) {
  return <div className={cx("rounded-xl px-4 py-3.5 text-[15px] font-medium", BADGE[tone])}>{children}</div>;
}
