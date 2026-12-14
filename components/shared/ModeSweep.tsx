"use client";
import { useEffect, useRef } from "react";
import {
  DotPaths,
  Palette,
  clamp,
  dotBudget,
  easeIO,
  emptyCloud,
  fontsReady,
  norm,
  samplePictures,
  warmPictures,
  sampleText,
  scaledPitch,
  smooth,
  visibleTextBlocks,
  type Cloud,
} from "./dotText";

/* timeline (ms) */
const LIFT = 150; // the page turns to dots as black rises behind them; the swap happens under that
/** the pan: old and new page side by side, moving together as one strip */
export const PAN_MS = 680;
const STAGGER = 0.08; // front-to-back spread along the strip (keeps the seam open, never overlapping)
const CLEAR_AT = PAN_MS - 120; // black falls away under the settling dots
const CLEAR = 240;
const END = PAN_MS + 160;

/**
 * Mode switch as one swipe of dots. Everything on screen (text and pictures)
 * becomes dots on a black screen, the shell swaps content (onMidpoint), the
 * new page is sampled the same way, then both pages slide across together
 * like one strip (`dir` +1: the new mode sits to the right, so they move
 * left) while the black falls away; onDone at the end.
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
      if (pics.size) await warmPictures([...pics], 350);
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
    const draw = (bg: number, cloud: Cloud | null, pos: (i: number) => [number, number, number] | null, alpha: number) => {
      ctx.clearRect(0, 0, w, h);
      if (bg > 0) {
        ctx.globalAlpha = bg;
        ctx.fillStyle = night;
        ctx.fillRect(0, 0, w, h);
        ctx.globalAlpha = 1;
      }
      if (!cloud || alpha <= 0) return;
      const P = new DotPaths(w, h);
      for (let i = 0; i < cloud.n; i++) {
        const q = pos(i);
        if (q) P.add(cloud.c[i], q[0], q[1], q[2]);
      }
      P.fill(ctx, pal, alpha);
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
      // 1) the page as it is, as dots, while black rises behind them
      const A = await Promise.race([capture(), new Promise<Cloud>((r) => setTimeout(() => r(emptyCloud()), 400))]);
      if (dead) return;
      await new Promise<void>((done) => {
        let t = 0;
        loop((dt) => {
          t += dt;
          draw(smooth(norm(t, 0, LIFT)), A, (i) => [A.x[i], A.y[i], A.r[i]], 1);
          if (t < LIFT) return true;
          done();
          return false;
        });
      });
      if (dead) return;
      // 2) swap under the black (the dots hold still while the new page mounts)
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
      // 3) one pan: the two pages sit side by side (the new one just off
      // screen on the side it lives on) and slide across together
      let revealed = false;
      cb.current.onPan?.();
      /** a dot's progress: one shared ease, the front of the strip a touch ahead */
      const slide = (q: number, lead: number) => easeIO(clamp((q - lead * STAGGER) / (1 - STAGGER)));
      // position along the strip, 0 at the front (old page then new page)
      const leadA = (x: number) => (d > 0 ? x / w : 1 - x / w) / 2;
      const leadB = (x: number) => 0.5 + (d > 0 ? x / w : 1 - x / w) / 2;
      loop((dt) => {
        tIn += dt;
        const bg = 1 - smooth(norm(tIn, CLEAR_AT, CLEAR_AT + CLEAR));
        const P = new DotPaths(w, h);
        const q = norm(tIn, 0, PAN_MS);
        for (let i = 0; i < A.n; i++) {
          const x = A.x[i] - d * w * slide(q, leadA(A.x[i]));
          if (x < -10 || x > w + 10) continue;
          P.add(A.c[i], x, A.y[i], A.r[i]);
        }
        for (let i = 0; i < B.n; i++) {
          const x = B.x[i] + d * w * (1 - slide(q, leadB(B.x[i])));
          if (x < -10 || x > w + 10) continue;
          P.add(B.c[i], x, B.y[i], B.r[i]);
        }
        ctx.clearRect(0, 0, w, h);
        if (bg > 0) {
          ctx.globalAlpha = bg;
          ctx.fillStyle = night;
          ctx.fillRect(0, 0, w, h);
          ctx.globalAlpha = 1;
        }
        P.fill(ctx, pal, 1 - smooth(norm(tIn, PAN_MS - 40, END)));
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
