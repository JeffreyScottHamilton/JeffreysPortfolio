"use client";
import { useLayoutEffect, useRef } from "react";
import type { Mode } from "./context";
import { PAN_MS } from "./ModeSweep";

const MODES = ["work", "explore"] as const;

export default function Header({
  mode,
  onMode,
  disabled,
}: {
  /** the tab to mark: the mode being switched to as soon as it is clicked */
  mode: Mode;
  onMode: (m: Mode) => void;
  disabled?: boolean;
}) {
  const nav = useRef<HTMLElement>(null);
  const ink = useRef<HTMLSpanElement>(null);
  const last = useRef<{ x: number; w: number } | null>(null);

  // one line under the tabs: its leading end stretches to the new tab first,
  // then the trailing end follows and it settles there, in step with the
  // page swipe (it starts when the pan does and lasts as long). Transform-only (a
  // composited animation), so it keeps moving while the new page mounts.
  useLayoutEffect(() => {
    const n = nav.current;
    const s = ink.current;
    if (!n || !s) return;
    const at = (x: number, w: number) => `translateX(${x}px) scaleX(${w / 100})`;
    const place = (animate: boolean) => {
      const b = n.querySelector<HTMLElement>(`button[data-mode="${mode}"]`);
      if (!b) return;
      const to = { x: b.offsetLeft, w: b.offsetWidth };
      const from = last.current;
      last.current = to;
      s.style.transform = at(to.x, to.w);
      s.style.opacity = "1";
      if (!animate || !from || from.x === to.x || matchMedia("(prefers-reduced-motion: reduce)").matches)
        return;
      // the stretched line spans both tabs: from the outer edge of one to the other
      const x0 = Math.min(from.x, to.x);
      const x1 = Math.max(from.x + from.w, to.x + to.w);
      s.getAnimations().forEach((a) => a.cancel());
      s.animate(
        [
          { transform: at(from.x, from.w), easing: "cubic-bezier(0.5, 0, 0.3, 1)" },
          { transform: at(x0, x1 - x0), offset: 0.46, easing: "cubic-bezier(0.4, 0, 0.2, 1)" },
          { transform: at(to.x, to.w) },
        ],
        { duration: PAN_MS },
      );
    };
    place(true);
    let first = true; // (an observer reports once on observe: skip that one)
    const ro = new ResizeObserver(() => (first ? (first = false) : place(false)));
    ro.observe(n);
    return () => ro.disconnect();
  }, [mode]);

  return (
    <header className="site-header">
      <nav ref={nav} className="mode-switch" aria-label="Portfolio mode">
        {MODES.map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={mode === m}
            disabled={disabled}
            data-intro="nav"
            data-mode={m}
            onClick={() => onMode(m)}
          >
            {m === "work" ? "Work" : "About"}
          </button>
        ))}
        <span ref={ink} className="mode-ink" aria-hidden="true" />
      </nav>
    </header>
  );
}
