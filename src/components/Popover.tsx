"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/** 누르면 작게 뜨는 창. 바깥 아무 곳이나 누르거나 Esc 를 누르면 닫힌다. 안의 링크를 눌러도 닫힌다. */
export function Popover({ label, trigger, triggerClass, panelClass, children }: { label?: string; trigger: ReactNode; triggerClass?: string; panelClass?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", down, true);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("pointerdown", down, true); document.removeEventListener("keydown", key); };
  }, [open]);
  return (
    <div ref={box} className="relative">
      <button type="button" aria-label={label} aria-expanded={open} onClick={() => setOpen(!open)} className={triggerClass}>{trigger}</button>
      {open && (
        <div className={`pop absolute z-50 rounded-2xl bg-white shadow-[0_8px_30px_rgba(0,0,0,0.14)] ${panelClass ?? "right-0 top-12 w-56 p-2"}`} onClick={(e) => { if ((e.target as HTMLElement).closest("a,[data-close]")) setOpen(false); }}>
          {children}
        </div>
      )}
    </div>
  );
}
