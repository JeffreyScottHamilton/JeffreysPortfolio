"use client";
import { useEffect, useRef } from "react";
import { SWEEP_COVER_MS, SWEEP_MS } from "./context";

/**
 * Halftone swipe between modes. The header tabs read left to right (Work,
 * About), so going to About the swipe travels right → left and going to Work
 * left → right (`dir`). A grid of dots grows in as a wave from the leading
 * edge until it covers the viewport; onMidpoint fires and the shell swaps
 * content and jumps to the top. The dots then shrink and slide off the far
 * edge in the same direction, revealing the new opening. One rAF loop.
 */
export default function ModeSweep({
  run,
  dir,
  onMidpoint,
  onReveal,
  onDone,
}: {
  run: number; // increment to trigger a sweep
  /** +1: the new mode sits to the right (sweep travels right → left); -1: left */
  dir: 1 | -1;
  onMidpoint: () => void;
  /** the dots start clearing: the new opening may begin animating */
  onReveal: () => void;
  onDone: () => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const cb = useRef({ onMidpoint, onReveal, onDone });
  useEffect(() => {
    cb.current = { onMidpoint, onReveal, onDone };
  });
  useEffect(() => {
    if (!run) return;
    const c = canvas.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) {
      cb.current.onMidpoint();
      cb.current.onReveal();
      cb.current.onDone();
      return;
    }
    const w = innerWidth,
      h = innerHeight,
      dpr = Math.min(devicePixelRatio || 1, 1.5);
    c.width = Math.round(w * dpr);
    c.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const css = getComputedStyle(document.documentElement);
    // both modes share the night palette
    const fill = css.getPropertyValue("--night").trim() || "#050505";

    const cell = 16;
    const cols = Math.ceil(w / cell) + 1,
      rows = Math.ceil(h / cell) + 1;
    const n = cols * rows;
    const seed = new Float32Array(n);
    /** 0 at the edge the swipe enters from, 1 at the far edge */
    const lead = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const v = Math.sin(i * 12.9898 + run * 7.13) * 43758.5453;
      seed[i] = v - Math.floor(v);
      const u = Math.min(1, ((i % cols) * cell) / w);
      // a slight lean so the front is not a straight vertical line
      const y = Math.floor(i / cols) * cell;
      lead[i] = Math.min(1, Math.max(0, (dir > 0 ? 1 - u : u) * 0.9 + (y / h) * 0.1));
    }
    const rMax = cell * 0.76; // a dot this size overlaps its neighbours
    const hold = 120; // ms of full cover while React commits the swap
    const outStart = SWEEP_COVER_MS + hold;
    const outLen = SWEEP_MS - outStart;
    const ease = (t: number) => 1 - Math.pow(1 - t, 3);
    const clamp = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);

    // Both modes share the night tone, so the cover alone would be unseen:
    // a band of light halftone dots rides the front of the wave and shows
    // which way the page is going.
    const ink = css.getPropertyValue("--ink").trim() || "#f4f1ea";
    // each dot's own window is short, so the wave reads as a front that
    // travels across the screen rather than the whole grid at once
    const COVER_W = 0.27,
      CLEAR_W = 0.32;
    const coverAt = (i: number) => lead[i] * 0.62 + seed[i] * 0.08;
    const clearAt = (i: number) => lead[i] * 0.58 + seed[i] * 0.1;
    const edge = (p: number, delayOf: (i: number) => number, win: number, drift: number) => {
      ctx.fillStyle = ink;
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const d = delayOf(i);
        const k = (p - d) / win;
        if (k <= 0 || k >= 1) continue;
        const r = cell * 0.2 * Math.sin(Math.PI * k);
        if (r < 0.3) continue;
        const x = (i % cols) * cell - dir * drift * ease(k) * (18 + seed[i] * 46),
          y = Math.floor(i / cols) * cell;
        ctx.moveTo(x + r, y);
        ctx.arc(x, y, r, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = fill;
    };

    let swapped = false,
      revealed = false,
      raf = 0;
    // Virtual clock: a long frame (the new mode mounting under full cover)
    // pauses the animation instead of skipping most of the reveal.
    let t = 0,
      last = performance.now();
    const frame = (now: number) => {
      t += Math.min(Math.max(0, now - last), 34);
      last = now;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = fill;
      if (t < SWEEP_COVER_MS) {
        // grow: a wave from the leading edge, ragged by a little noise
        const p = t / SWEEP_COVER_MS;
        if (p > 0.97) ctx.fillRect(0, 0, w, h);
        else {
          ctx.beginPath();
          for (let i = 0; i < n; i++) {
            const k = ease(clamp((p - coverAt(i)) / COVER_W));
            if (k <= 0) continue;
            const x = (i % cols) * cell,
              y = Math.floor(i / cols) * cell;
            const r = rMax * k;
            ctx.moveTo(x + r, y);
            ctx.arc(x, y, r, 0, Math.PI * 2);
          }
          ctx.fill();
          edge(p, coverAt, COVER_W, 0);
        }
      } else if (t < outStart) {
        ctx.fillRect(0, 0, w, h);
      } else {
        // shrink + slide on: the leading edge clears first and the dots
        // drift the way the swipe travels, off the far edge
        const p = clamp((t - outStart) / outLen);
        ctx.beginPath();
        for (let i = 0; i < n; i++) {
          const k = clamp((p - clearAt(i)) / CLEAR_W);
          if (k >= 1) continue;
          const e = ease(k);
          const gx = (i % cols) * cell,
            gy = Math.floor(i / cols) * cell;
          const push = e * (18 + seed[i] * 46);
          const x = gx - dir * push,
            y = gy;
          const r = rMax * (1 - e);
          if (r < 0.3) continue;
          ctx.moveTo(x + r, y);
          ctx.arc(x, y, r, 0, Math.PI * 2);
        }
        ctx.fill();
        edge(p, clearAt, CLEAR_W, 1);
      }
      if (!swapped && t >= SWEEP_COVER_MS) {
        swapped = true;
        cb.current.onMidpoint();
      }
      if (!revealed && t >= outStart) {
        revealed = true;
        cb.current.onReveal();
      }
      if (t < SWEEP_MS) raf = requestAnimationFrame(frame);
      else {
        ctx.clearRect(0, 0, w, h);
        cb.current.onDone();
      }
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ctx.clearRect(0, 0, w, h);
    };
  }, [run]);
  return <canvas ref={canvas} className="mode-sweep" aria-hidden="true" />;
}
