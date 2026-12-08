/**
 * Film → head, in the Work hero's style (components/work/HalftoneMorph.ts):
 * the dots never fly. One fixed dot grid on the shared dot layer carries two
 * halftones, the film (where it stands when the journey lets go) and the head
 * (where it lands when the contact pins). A soft front sweeps top → bottom
 * with p and each dot resizes from one to the other, with a little curl
 * "ink flow" drift and a faint red/cyan fringe while it moves. Pure in p
 * (scrubbed, reversible). The real film fades as the grid takes over; the
 * real head fades in as the grid lets go.
 */
import { acquireLayer, curl, DotPaths, norm, Palette, smooth, type LayerHandle } from "@/components/shared/dotText";

export type Rect = { x: number; y: number; w: number; h: number };
export type Painter = (g: CanvasRenderingContext2D) => void;

/** front width (share of the grid's height) */
const BAND = 0.45;
/** grid pitch, px */
const pitch = () => (innerWidth < 1280 ? 4.5 : 5);

/** luminance 0..1 of a CSS colour */
function lumOf(css: string) {
  const g = document.createElement("canvas").getContext("2d");
  if (!g) return 0;
  g.fillStyle = css;
  g.fillRect(0, 0, 1, 1);
  const [r, gg, b] = g.getImageData(0, 0, 1, 1).data;
  return (0.2126 * r + 0.7152 * gg + 0.0722 * b) / 255;
}

export class LatticeMorph {
  private pal = new Palette();
  private n = 0;
  private x = new Float32Array(0);
  private y = new Float32Array(0);
  private yn = new Float32Array(0);
  private ra = new Float32Array(0);
  private rb = new Float32Array(0);
  private ca = new Uint16Array(0);
  private cb = new Uint16Array(0);
  private red = 0;
  private cyan = 0;
  private layer: LayerHandle | null = null;
  private p = 0;
  private alive = true;

  constructor(
    private o: {
      /** the source, drawn in viewport px, and where it is */
      a: () => { rect: Rect; draw: Painter } | null;
      /** the target, drawn in viewport px, and where it is */
      b: () => { rect: Rect; draw: Painter } | null;
      /** real elements faded as the grid takes over / lets go */
      fadeA?: HTMLElement | null;
      fadeB?: HTMLElement | null;
    },
  ) {
    this.red = this.pal.idx("rgb(255,70,70)");
    this.cyan = this.pal.idx("rgb(70,220,255)");
  }

  measure() {
    if (!this.alive) return;
    const A = this.o.a();
    const B = this.o.b();
    if (!A || !B) {
      this.n = 0;
      this.update(this.p);
      return;
    }
    const P = pitch();
    const x0 = Math.min(A.rect.x, B.rect.x);
    const y0 = Math.min(A.rect.y, B.rect.y);
    const x1 = Math.max(A.rect.x + A.rect.w, B.rect.x + B.rect.w);
    const y1 = Math.max(A.rect.y + A.rect.h, B.rect.y + B.rect.h);
    const cols = Math.max(1, Math.floor((x1 - x0) / P));
    const rows = Math.max(1, Math.floor((y1 - y0) / P));
    const ground = lumOf(getComputedStyle(document.body).backgroundColor || "#000");
    const field = (side: { draw: Painter }) => {
      const c = document.createElement("canvas");
      c.width = cols;
      c.height = rows;
      const g = c.getContext("2d", { willReadFrequently: true });
      if (!g) return null;
      g.imageSmoothingQuality = "high";
      g.scale(1 / P, 1 / P);
      g.translate(-x0, -y0);
      try {
        side.draw(g);
        return g.getImageData(0, 0, cols, rows).data;
      } catch {
        return null;
      }
    };
    const da = field(A);
    const db = field(B);
    if (!da || !db) return;
    const q = (v: number) => Math.min(255, Math.round(v / 40) * 40);
    const xs: number[] = [];
    const ys: number[] = [];
    const yns: number[] = [];
    const ras: number[] = [];
    const rbs: number[] = [];
    const cas: number[] = [];
    const cbs: number[] = [];
    const dot = (d: Uint8ClampedArray, k: number) => {
      const a = d[k + 3] / 255;
      const lum = (0.2126 * d[k] + 0.7152 * d[k + 1] + 0.0722 * d[k + 2]) / 255;
      const w = a * Math.min(1, Math.abs(lum - ground) * 1.15);
      return w < 0.06 ? 0 : P * 0.5 * Math.sqrt(w);
    };
    const col = (d: Uint8ClampedArray, k: number) => this.pal.idx(`rgb(${q(d[k])},${q(d[k + 1])},${q(d[k + 2])})`);
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        const k = (j * cols + i) * 4;
        const rA = dot(da, k);
        const rB = dot(db, k);
        if (!rA && !rB) continue;
        xs.push(x0 + (i + 0.5) * P);
        ys.push(y0 + (j + 0.5) * P);
        yns.push((j + 0.5) / rows);
        ras.push(rA);
        rbs.push(rB);
        cas.push(rA ? col(da, k) : col(db, k));
        cbs.push(rB ? col(db, k) : col(da, k));
      }
    this.n = xs.length;
    this.x = Float32Array.from(xs);
    this.y = Float32Array.from(ys);
    this.yn = Float32Array.from(yns);
    this.ra = Float32Array.from(ras);
    this.rb = Float32Array.from(rbs);
    this.ca = Uint16Array.from(cas);
    this.cb = Uint16Array.from(cbs);
    this.update(this.p);
  }

  /** 0: the real film; 1: the real head */
  update(p: number) {
    if (!this.alive) return;
    this.p = p;
    // the grid swaps in for the film at once and hands over to the head at the end
    const inA = smooth(norm(p, 0, 0.04));
    const outB = smooth(norm(p, 0.9, 1));
    const fa = this.o.fadeA?.style;
    const fb = this.o.fadeB?.style;
    if (fa) fa.opacity = p <= 0 ? "" : (1 - inA).toFixed(3);
    if (fb) fb.opacity = p >= 1 ? "" : outB.toFixed(3);
    const show = this.n > 0 && p > 0 && p < 1;
    if (!show) {
      this.layer?.paint(null);
      return;
    }
    if (!this.layer) this.layer = acquireLayer();
    const alpha = inA * (1 - outB);
    // the front: from just above the grid to just below it over p 0.04..0.9
    const f = norm(p, 0.04, 0.9) * (1 + BAND) - BAND;
    const t = p * 6;
    this.layer.paint((ctx, W, H) => {
      const D = new DotPaths(W, H);
      const F = new DotPaths(W, H);
      const { x, y, yn, ra, rb, ca, cb } = this;
      for (let m = 0; m < this.n; m++) {
        const e = smooth(norm(f, yn[m] - BAND, yn[m]));
        const r = ra[m] + (rb[m] - ra[m]) * e;
        if (r < 0.15) continue;
        const s = Math.sin(Math.PI * e);
        let px = x[m];
        let py = y[m];
        if (s > 0.02) {
          const [cx, cy] = curl(px, py, t);
          px += cx * 6 * s;
          py += cy * 6 * s;
          if (s > 0.35) {
            F.add(this.red, px - 1.4 * s, py, r * 0.8);
            F.add(this.cyan, px + 1.4 * s, py, r * 0.8);
          }
        }
        D.add(e < 0.5 ? ca[m] : cb[m], px, py, r);
      }
      F.fill(ctx, this.pal, alpha * 0.28);
      D.fill(ctx, this.pal, alpha);
    });
  }

  destroy() {
    this.alive = false;
    this.layer?.release();
    this.layer = null;
    if (this.o.fadeA) this.o.fadeA.style.opacity = "";
    if (this.o.fadeB) this.o.fadeB.style.opacity = "";
  }
}
