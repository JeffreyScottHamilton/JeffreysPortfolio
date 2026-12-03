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
  sampleText,
  scaledPitch,
  smooth,
  visibleTextBlocks,
  type Cloud,
} from "./dotText";

/* timeline (ms) */
const LIFT = 150; // the page turns to dots as black rises behind them; the swap happens under that
const OUT = 470; // the old page's dots stream away
const IN_AT = 130; // (from the start of OUT) the new page's dots start streaming in
const IN = 560;
const CLEAR_AT = IN_AT + IN - 110; // black falls away under the settling dots
const CLEAR = 260;
const END = IN_AT + IN + 190;
const TRAVEL = 1.15; // × viewport width each dot travels

/**
 * Mode switch as one swipe of dots. Everything on screen (text and pictures)
 * becomes dots on a black screen, the dots stream off the side the page is
 * leaving by (`dir` +1: towards the left, the new mode sits to the right), the
 * shell swaps content at full black (onMidpoint), then the new page is
 * sampled the same way and its dots stream in from the other side and settle
 * into it while the black falls away (onReveal), onDone at the end.
 */
export default function ModeSweep({
  run,
  dir,
  getMain,
  onMidpoint,
  onReveal,
  onDone,
}: {
  run: number; // increment to trigger a sweep
  /** +1: the new mode sits to the right (dots travel right → left); -1: left */
  dir: 1 | -1;
  getMain: () => HTMLElement | null;
  onMidpoint: () => void;
  /** the black is falling away: the new page shows */
  onReveal: () => void;
  onDone: () => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const cb = useRef({ onMidpoint, onReveal, onDone, getMain, dir });
  useEffect(() => {
    cb.current = { onMidpoint, onReveal, onDone, getMain, dir };
  });
  useEffect(() => {
    if (!run) return;
    const c = canvas.current;
    const ctx = c?.getContext("2d");
    const { dir: d } = cb.current;
    if (!c || !ctx) {
      cb.current.onMidpoint();
      const T0 = performance.now();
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
      for (const e of main.querySelectorAll<HTMLElement>("img, canvas")) {
        const r = e.getBoundingClientRect();
        if (r.width < 24 || r.height < 24 || r.bottom < 0 || r.top > h || r.right < 0 || r.left > w) continue;
        if (e.checkVisibility && !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
        if (e.parentElement) pics.add(e.parentElement);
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
            ? samplePictures([...pics], { palette: pal, origin: { left: 0, top: 0 }, maxDots: Math.round(budget * 0.45) })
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
    const seedOf = (i: number) => {
      const v = Math.sin(i * 12.9898 + run * 7.13) * 43758.5453;
      return v - Math.floor(v);
    };
    /** 0 for the dots at the front of the swipe, 1 at the back */
    const leadOf = (x: number) => clamp(d > 0 ? x / w : 1 - x / w);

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
    /** a dot's progress through a stream: front first, a little ragged */
    const stream = (q: number, i: number, x: number) => {
      const delay = leadOf(x) * 0.32 + seedOf(i) * 0.12;
      return easeIO(clamp((q - delay) / 0.56));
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
      const B = await Promise.race([capture(), new Promise<Cloud>((r) => setTimeout(() => r(emptyCloud()), 600))]);
      if (dead) return;
      // 3) one pan: the old dots stream out, the new page's dots stream in behind them
      let revealed = false;
      loop((dt) => {
        tIn += dt;
        const bg = 1 - smooth(norm(tIn, CLEAR_AT, CLEAR_AT + CLEAR));
        const P = new DotPaths(w, h);
        const qo = norm(tIn, 0, OUT);
        if (qo < 1)
          for (let i = 0; i < A.n; i++) {
            const e = stream(qo, i, A.x[i]);
            const x = A.x[i] - d * w * TRAVEL * e;
            if (x < -10 || x > w + 10) continue;
            P.add(A.c[i], x, A.y[i] + Math.sin(seedOf(i) * 40) * 10 * e, A.r[i] * (1 - 0.25 * e));
          }
        const qi = norm(tIn, IN_AT, IN_AT + IN);
        if (qi > 0)
          for (let i = 0; i < B.n; i++) {
            const e = stream(qi, i, B.x[i]);
            const x = B.x[i] + d * w * TRAVEL * (1 - e);
            if (x < -10 || x > w + 10) continue;
            P.add(B.c[i], x, B.y[i] + Math.sin(seedOf(i + 7) * 40) * 10 * (1 - e), B.r[i] * (0.75 + 0.25 * e));
          }
        ctx.clearRect(0, 0, w, h);
        if (bg > 0) {
          ctx.globalAlpha = bg;
          ctx.fillStyle = night;
          ctx.fillRect(0, 0, w, h);
          ctx.globalAlpha = 1;
        }
        P.fill(ctx, pal, 1 - smooth(norm(tIn, IN_AT + IN - 40, END)));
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
