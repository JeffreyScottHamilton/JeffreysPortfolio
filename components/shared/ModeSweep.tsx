"use client";
import { useEffect, useRef } from "react";
import {
  DotPaths,
  Palette,
  curl,
  dotBudget,
  emptyCloud,
  fontsReady,
  norm,
  samplePictures,
  sampleText,
  scaledPitch,
  smooth,
  visibleTextBlocks,
  type Cloud,
} from "./dotText";

/* timeline (ms) */
const LIFT = 220; // the page turns into the dot grid as black rises behind it; the swap happens under that
/** the morph: the grid's dots resize from the old page into the new one on a sweeping front */
export const PAN_MS = 950;
const BAND = 0.42; // width of the front (share of the screen)
const DRIFT = 4; // px, peak ink-flow drift
const FRINGE = 2.2; // px, peak red/cyan offset
const PUSH = 5; // px, the front nudges dots the way it travels
const CLEAR_AT = PAN_MS - 60; // black falls away under the settled grid
const CLEAR = 300;
const END = CLEAR_AT + CLEAR;
const pitchFor = (w: number) => (w < 720 ? 4 : w < 1280 ? 4.5 : 5);

/**
 * Mode switch in the Work hero's halftone style. Everything on screen (text
 * and pictures) becomes one fixed dot grid on a black screen, the shell swaps
 * content (onMidpoint), the new page is sampled onto the same grid, then a
 * front sweeps across (`dir` +1: from the right, where the new mode sits)
 * and each dot resizes from the old page to the new one with a little ink
 * drift and a red/cyan fringe; the black falls away; onDone at the end.
 */
/** how opaque an element really is on screen: its opacity times its ancestors' */
function shownOpacity(e: HTMLElement) {
  let o = 1;
  for (let n: HTMLElement | null = e; n && o > 0; n = n.parentElement) o *= parseFloat(getComputedStyle(n).opacity) || 0;
  return o;
}

export default function ModeSweep({
  run,
  dir,
  getMain,
  onMidpoint,
  onReveal,
  onPan,
  onDone,
}: {
  run: number; // increment to trigger a sweep
  /** +1: the new mode sits to the right (dots travel right → left); -1: left */
  dir: 1 | -1;
  getMain: () => HTMLElement | null;
  onMidpoint: () => void;
  /** the black is falling away: the new page shows */
  onReveal: () => void;
  /** the pan starts (the tab underline moves with it, over PAN_MS) */
  onPan?: () => void;
  onDone: () => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const cb = useRef({ onMidpoint, onReveal, onPan, onDone, getMain, dir });
  useEffect(() => {
    cb.current = { onMidpoint, onReveal, onPan, onDone, getMain, dir };
  });
  useEffect(() => {
    if (!run) return;
    const c = canvas.current;
    const ctx = c?.getContext("2d");
    const { dir: d } = cb.current;
    if (!c || !ctx) {
      cb.current.onMidpoint();
      cb.current.onPan?.();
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
    const night =
      getComputedStyle(document.documentElement).getPropertyValue("--night").trim() || "#050505";
    const pal = new Palette();
    let dead = false;
    let tIn = 0;

    /** what is on screen in `main`, as dots (viewport px) */
    const capture = async (): Promise<Cloud> => {
      const main = cb.current.getMain();
      if (!main) return emptyCloud();
      await fontsReady();
      const budget = dotBudget();
      const pics = new Set<HTMLElement>();
      const boxes = new Set<string>();
      for (const e of main.querySelectorAll<HTMLElement>("img, canvas")) {
        const r = e.getBoundingClientRect();
        if (r.width < 24 || r.height < 24 || r.bottom < 0 || r.top > h || r.right < 0 || r.left > w) continue;
        if (e.checkVisibility && !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
        // a faded-out picture still has its pixels: skip it unless it shows
        if (shownOpacity(e) < 0.35) continue;
        // the picture itself, as drawn on screen (its container can hold
        // hidden ones, like the Work hero portrait under the board); one per
        // box (the portrait's glow canvas sits on the same box as its dots)
        const key = `${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.width)}`;
        if (boxes.has(key)) continue;
        boxes.add(key);
        pics.add(e);
      }
      const [T, P] = await Promise.all([
        sampleText(visibleTextBlocks(main), {
          palette: pal,
          pitch: scaledPitch,
          skipHidden: false,
          maxDots: Math.round(budget * 0.45),
        }).catch(emptyCloud),
        Promise.resolve(
          pics.size
            ? samplePictures([...pics], { palette: pal, origin: { left: 0, top: 0 }, maxDots: Math.round(budget * 0.45), ground: night })
            : emptyCloud(),
        ),
      ]);
      const n = T.n + P.n;
      const out: Cloud = { n, x: new Float32Array(n), y: new Float32Array(n), r: new Float32Array(n), c: new Uint16Array(n) };
      // pictures first, text drawn over them
      for (const [k, src] of [[0, P], [P.n, T]] as const) {
        out.x.set(src.x, k);
        out.y.set(src.y, k);
        out.r.set(src.r, k);
        out.c.set(src.c, k);
      }
      return out;
    };
    // ---- the shared grid
    const P = pitchFor(w);
    const cols = Math.ceil(w / P) + 1,
      rows = Math.ceil(h / P) + 1,
      N = cols * rows;
    const RED = pal.idx("rgb(255,59,47)"),
      CYAN = pal.idx("rgb(53,200,224)");
    /** a cloud as dot radii and colours on the grid (cell coverage → dot size) */
    const field = (cl: Cloud) => {
      const r = new Float32Array(N),
        c = new Uint16Array(N);
      if (!cl.n) return { r, c };
      const off = document.createElement("canvas");
      off.width = cols;
      off.height = rows;
      const g = off.getContext("2d", { willReadFrequently: true });
      if (!g) return { r, c };
      g.setTransform(1 / P, 0, 0, 1 / P, 0.5 / P, 0.5 / P);
      const D = new DotPaths(w + 16, h + 16);
      for (let i = 0; i < cl.n; i++) D.add(cl.c[i], cl.x[i], cl.y[i], cl.r[i]);
      D.fill(g, pal, 1);
      const px = g.getImageData(0, 0, cols, rows).data;
      for (let k = 0; k < N; k++) {
        const a = px[k * 4 + 3] / 255;
        const wgt = Math.min(1, a * 1.5);
        if (wgt < 0.05) continue;
        r[k] = P * 0.4 * Math.sqrt(wgt);
        const q = (v: number) => Math.min(255, Math.round(v / 24) * 24);
        c[k] = pal.idx(`rgb(${q(px[k * 4])},${q(px[k * 4 + 1])},${q(px[k * 4 + 2])})`);
      }
      return { r, c };
    };
    const paint = (bg: number, alpha: number, fn: (main: DotPaths, fr: DotPaths) => void) => {
      ctx.clearRect(0, 0, w, h);
      if (bg > 0) {
        ctx.globalAlpha = bg;
        ctx.fillStyle = night;
        ctx.fillRect(0, 0, w, h);
        ctx.globalAlpha = 1;
      }
      const M = new DotPaths(w, h),
        F = new DotPaths(w, h);
      fn(M, F);
      F.fill(ctx, pal, alpha * 0.4);
      M.fill(ctx, pal, alpha);
    };
    let raf = 0;
    const loop = (fn: (dt: number) => boolean) => {
      let last = performance.now();
      const frame = (now: number) => {
        if (dead) return;
        // virtual clock: a long frame pauses instead of skipping ahead
        const dt = Math.min(Math.max(0, now - last), 34);
        last = now;
        if (fn(dt)) raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
    };
    const nextFrames = (k: number) =>
      new Promise<void>((res) => {
        const f = () => (k-- <= 0 ? res() : requestAnimationFrame(f));
        requestAnimationFrame(f);
      });

    (async () => {
      // 1) the page as it is, as the dot grid, while black rises behind it
      const A = await Promise.race([capture(), new Promise<Cloud>((r) => setTimeout(() => r(emptyCloud()), 400))]);
      if (dead) return;
      const FA = field(A);
      await new Promise<void>((done) => {
        let t = 0;
        loop((dt) => {
          t += dt;
          const k = smooth(norm(t, 0, LIFT));
          paint(k, k, (M) => {
            for (let j = 0, i = 0; j < rows; j++)
              for (let x = 0; x < cols; x++, i++) if (FA.r[i]) M.add(FA.c[i], x * P, j * P, FA.r[i]);
          });
          if (t < LIFT) return true;
          done();
          return false;
        });
      });
      if (dead) return;
      // 2) swap under the black (the grid holds still while the new page mounts)
      const oldMain = cb.current.getMain();
      cb.current.onMidpoint();
      // sample only once the new page has replaced the old one (else the old
      // page, already scrolled back to its top, would be what streams in)
      const t0 = performance.now();
      do await nextFrames(1);
      while (!dead && cb.current.getMain() === oldMain && performance.now() - t0 < 2000);
      await nextFrames(1);
      // the new page's portrait draws a frame or two after mounting: wait for
      // it, else the hidden photo underneath is what turns into dots
      const t1 = performance.now();
      const drawn = () =>
        [...(cb.current.getMain()?.querySelectorAll<HTMLElement>(".portrait") ?? [])].every(
          (p) => p.dataset.ready || p.dataset.fallback,
        );
      while (!dead && !drawn() && performance.now() - t1 < 700) await nextFrames(1);
      const B = await Promise.race([capture(), new Promise<Cloud>((r) => setTimeout(() => r(emptyCloud()), 600))]);
      if (dead) return;
      const FB = field(B);
      // 3) the front sweeps across from the new page's side; each dot resizes
      // old → new as it passes, drifting like ink with a red/cyan fringe
      // (where a column sits along the sweep, 0 = first; a slow ragged edge)
      const lead = new Float32Array(N);
      for (let j = 0, i = 0; j < rows; j++)
        for (let x = 0; x < cols; x++, i++) {
          const u = d > 0 ? 1 - (x * P) / w : (x * P) / w;
          lead[i] = u * 0.92 + 0.04 + 0.04 * Math.sin(j * P * 0.011 + 1.3) + 0.015 * Math.sin(j * P * 0.05);
        }
      let revealed = false;
      cb.current.onPan?.();
      loop((dt) => {
        tIn += dt;
        const f = norm(tIn, 0, PAN_MS) * (1 + BAND) - BAND;
        const ts = tIn * 0.0012;
        const bg = 1 - smooth(norm(tIn, CLEAR_AT, END));
        paint(bg, 1 - smooth(norm(tIn, CLEAR_AT + 40, END)), (M, F) => {
          for (let j = 0, i = 0; j < rows; j++)
            for (let x = 0; x < cols; x++, i++) {
              const ra = FA.r[i],
                rb = FB.r[i];
              if (!ra && !rb) continue;
              const e = smooth(norm(f, lead[i] - BAND, lead[i]));
              const r = ra + (rb - ra) * e;
              let px = x * P,
                py = j * P;
              const s = Math.sin(Math.PI * e);
              if (s > 0.01) {
                const [cx, cy] = curl(px, py, ts);
                px += cx * DRIFT * s - d * PUSH * s;
                py += cy * DRIFT * s;
                if (s > 0.15) {
                  const o = FRINGE * s;
                  F.add(RED, px - o, py, r);
                  F.add(CYAN, px + o, py, r);
                }
              }
              M.add(e < 0.5 ? (ra ? FA.c[i] : FB.c[i]) : rb ? FB.c[i] : FA.c[i], px, py, r);
            }
        });
        if (!revealed && tIn >= CLEAR_AT) {
          revealed = true;
          cb.current.onReveal();
        }
        if (tIn < END) return true;
        ctx.clearRect(0, 0, w, h);
        cb.current.onDone();
        return false;
      });
    })();

    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      ctx.clearRect(0, 0, w, h);
    };
  }, [run]);
  return <canvas ref={canvas} className="mode-sweep" aria-hidden="true" />;
}
