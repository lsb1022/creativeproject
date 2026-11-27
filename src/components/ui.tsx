import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

type Tone = "blue" | "green" | "red" | "grey" | "orange";
const cx = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(" ");

const BTN = {
  base: "inline-flex items-center justify-center gap-2 rounded-ctl font-semibold transition-colors disabled:opacity-40 disabled:pointer-events-none",
  size: { md: "h-12 px-5 text-[15px]", lg: "h-14 px-6 text-base", sm: "h-9 px-3.5 text-sm" },
  kind: {
    primary: "bg-brand text-white hover:bg-brand-strong",
    weak: "bg-brand-weak text-brand-strong hover:bg-[#d6e9ff]",
    ghost: "bg-fill text-body hover:bg-line",
    danger: "bg-danger-weak text-danger hover:bg-[#ffdfe1]",
    dark: "bg-ink text-white hover:bg-body",
  },
};
type BtnStyle = { kind?: keyof typeof BTN.kind; size?: keyof typeof BTN.size; block?: boolean };
const btnClass = ({ kind = "primary", size = "md", block }: BtnStyle, extra?: string) =>
  cx(BTN.base, BTN.size[size], BTN.kind[kind], block && "w-full", extra);

export function Button({ kind, size, block, className, ...p }: BtnStyle & ComponentProps<"button">) {
  return <button className={btnClass({ kind, size, block }, className)} {...p} />;
}
export function LinkButton({ kind, size, block, className, ...p }: BtnStyle & ComponentProps<typeof Link>) {
  return <Link className={btnClass({ kind, size, block }, className)} {...p} />;
}

export function Card({ className, ...p }: ComponentProps<"div">) {
  return <div className={cx("rounded-card bg-white p-6", className)} {...p} />;
}

const BADGE: Record<Tone, string> = {
  blue: "bg-brand-weak text-brand-strong",
  green: "bg-ok-weak text-[#008a50]",
  red: "bg-danger-weak text-danger",
  grey: "bg-fill text-sub",
  orange: "bg-warn-weak text-[#c96a00]",
};
export function Badge({ tone = "grey", children }: { tone?: Tone; children: ReactNode }) {
  return <span className={cx("inline-flex items-center rounded-lg px-2.5 py-[7px] text-xs font-semibold leading-none", BADGE[tone])}>{children}</span>;
}

export function Stat({ label, value, sub }: { label: string; value: ReactNode; sub?: ReactNode }) {
  return (
    <div className="min-w-0 flex-1 rounded-ctl bg-bg px-4 py-3">
      <div className="text-xs text-mute">{label}</div>
      <div className="mt-1 truncate text-lg font-bold text-ink">{value}</div>
      {sub && <div className="mt-0.5 text-xs text-mute">{sub}</div>}
    </div>
  );
}

export function PageHead({ title, sub, back, right }: { title: string; sub?: string; back?: string; right?: ReactNode }) {
  return (
    <div className="mb-8 flex items-start justify-between gap-6">
      <div className="flex items-start gap-3">
        {back && (
          <Link href={back} aria-label="뒤로" className="mt-0.5 grid size-10 place-items-center rounded-full hover:bg-fill">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M12.5 4.5 7 10l5.5 5.5" stroke="#191f28" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </Link>
        )}
        <div>
          <h1 className="text-[28px] font-bold leading-tight text-ink">{title}</h1>
          {sub && <p className="mt-1.5 text-[15px] text-sub">{sub}</p>}
        </div>
      </div>
      {right}
    </div>
  );
}

export function Stepper({ steps, current }: { steps: readonly string[]; current: number }) {
  return (
    <ol className="flex items-center gap-2 rounded-full border border-line bg-white px-5 py-3 text-sm">
      {steps.map((s, i) => (
        <li key={s} className="flex items-center gap-2">
          <span className={cx("grid size-6 place-items-center rounded-full text-xs font-bold", i < current ? "bg-brand-weak text-brand" : i === current ? "bg-brand text-white" : "bg-fill text-mute")}>
            {i < current ? "✓" : i + 1}
          </span>
          <span className={cx(i === current ? "font-semibold text-ink" : i < current ? "text-sub" : "text-mute")}>{s}</span>
          {i < steps.length - 1 && <span className={cx("mx-1 h-0.5 w-5 rounded", i < current ? "bg-brand" : "bg-line")} />}
        </li>
      ))}
    </ol>
  );
}

export function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2 text-[15px]">
      <span className="text-sub">{label}</span>
      <span className="text-right font-medium text-ink">{children}</span>
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-card bg-white px-6 py-14 text-center text-[15px] text-mute">{children}</div>;
}

export function Notice({ tone = "blue", children }: { tone?: Tone; children: ReactNode }) {
  return <div className={cx("rounded-ctl px-4 py-3 text-sm", BADGE[tone])}>{children}</div>;
}
