"use client";
import {
  type CSSProperties,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { GLYPHS, usePortfolio } from "@/components/shared/context";
import { contact, journey } from "@/content/portfolio";
import { lifeVideo } from "@/content/media";
import { ICON } from "@/components/shared/ContactList";
import LifeVideo from "./LifeVideo";
import { AccentLines } from "./parts";
import { ChapterDots, chapterAlpha } from "./chapterDots";
import { buildHandoffSource, type HandoffSource } from "./handoff";
import { YearField, type YearSpec } from "./yearField";
import { SNAP_FEEL } from "@/components/shared/scrollSnap";

/**
 * Presentation for each chapter of `journey` (content/portfolio.ts).
 * Headline lines follow the reference frames and only restate facts from the
 * content; prose comes from the content text. `asideFrom` splits the last
 * sentence into the small second note shown under a short rule.
 */
const CHAPTERS = [
  {
    id: "ch-2018",
    year: { text: "2018" },
    lines: ["It started", "with eggs."],
    asideFrom: 0,
    links: [],
  },
  {
    id: "ch-2022",
    year: { text: "2022" },
    lines: ["Making things."],
    asideFrom: 0,
    links: [
      { href: contact.youtube, label: "YouTube · Jeffrey_Creates", icon: "youtube" },
      { href: contact.vr, label: "VR videos · JeffreyVR6399", icon: "youtube" },
    ],
  },
  {
    id: "ch-2024",
    year: { text: "2024" },
    lines: ["New place."],
    asideFrom: 0,
    links: [
      { href: contact.modrinth, label: "Minecraft mods" },
    ],
  },
  {
    id: "ch-now",
    year: { text: "now", weight: 500 },
    lines: ["Still creating."],
    asideFrom: 0,
    links: [],
  },
] as const satisfies readonly {
  id: string;
  year: YearSpec;
  lines: readonly string[];
  asideFrom: number;
  links: readonly { href: string; label: string; icon?: keyof typeof ICON }[];
}[];

const YEARS: YearSpec[] = CHAPTERS.map((c) => ({ ...c.year }));
const LAST = CHAPTERS.length - 1;

function sentences(text: string) {
  return text.match(/[^.!?]+[.!?]+/g)?.map((s) => s.trim()) ?? [text];
}

/**
 * Where things sit on the pinned stage, as % of the screen: x is the centre of
 * the year and of the words under it, y the top of each. The placement is the
 * story: a mini timeline. Each year takes the next column left to right
 * (2018 → 2022 → 2023–24 → now) and the earlier ones stay, lighter, so you
 * see the whole path build. The words under the newest year are the ones you
 * read. Under "now" there are no words but the film, small; scrolling on,
 * every dot pours into it and it grows to fill the stage.
 */
type Spot = readonly [number, number];
type Layout = { year: Spot; text: Spot };
const COLS = [14, 38, 62, 86];
const LAYOUTS: { wide: Layout[]; narrow: Layout[] } = {
  wide: COLS.map((x) => ({ year: [x, 15], text: [x, 36] }) as Layout),
  narrow: COLS.map((x) => ({ year: [x, 15], text: [x, 31] }) as Layout),
};
const NARROW = "(max-width: 1024px)";
const pos = (p: Spot): CSSProperties => ({ "--x": p[0], "--y": p[1] }) as CSSProperties;

/** scroll steps on the stage: the years, then one more where the film grows to fill it */
const STEPS = LAST + 1;
/** the film's small spot under "now", px on a W×H stage */
const smallFilm = (L: Layout[], W: number, H: number) => {
  const [x, y] = L[LAST].text;
  const w = W * 0.22;
  return { x: (x / 100) * W - w / 2, y: (y / 100) * H, w, h: (w * 9) / 16 };
};

/* ------------------------------------------------------------ scrub maths */

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (v: number) => v * v * (3 - 2 * v);

/** pinned progress 0..1 → chapter position 0..LAST with rests on each year */
function chapterAt(P: number) {
  const raw = clamp01(P) * STEPS;
  const k = Math.min(STEPS - 1, Math.floor(raw));
  const f = raw - k;
  return k + smooth(clamp01((f - 0.22) / 0.56));
}

/* ------------------------------------------------------------ text pieces */

function ChapterHeading({ id, lines, hidden }: { id: string; lines: readonly string[]; hidden?: boolean }) {
  // on the stage the year and the words carry it: the heading is for readers only
  if (hidden)
    return (
      <h3 id={id} className="sr-only">
        {lines.join(" ")}
      </h3>
    );
  return (
    <h3 id={id} className="x-chapter-title">
      <span className="sr-only">{lines.join(" ")}</span>
      <span aria-hidden="true">
        <AccentLines lines={[...lines]} />
      </span>
    </h3>
  );
}

/** Real links for a year (framed pills: the dot sampler carries their frames too). */
function Links({ links }: { links: (typeof CHAPTERS)[number]["links"] }) {
  if (!links.length) return null;
  return (
    <ul className="x-j-links">
      {links.map((l) => (
        <li key={l.href}>
          <a href={l.href} target="_blank" rel="noopener noreferrer" data-dot-frame="">
            {"icon" in l && l.icon ? (
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
                <path d={ICON[l.icon]} fill="currentColor" fillRule="evenodd" />
              </svg>
            ) : null}
            <span>{l.label}</span>
            <span className="sr-only"> (opens in a new tab)</span>
            <span aria-hidden="true">↗</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

/** Small dot year for the stacked layout: builds once when it scrolls in. */
function MiniYear({ spec, label }: { spec: YearSpec; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { reducedMotion } = usePortfolio();
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    let field: YearField | null = null;
    let done = false;
    const io = new IntersectionObserver(
      (e) => {
        if (done || !e.some((x) => x.isIntersecting)) return;
        done = true;
        io.disconnect();
        try {
          field = new YearField(c, {
            years: [spec],
            count: 800, // a ~320×110 canvas reads as a full year at this count; phones scroll smoother
            fill: 0.9,
            boxW: 0.94,
            boxH: 0.74,
            tau: 280,
            orbit: false,
            glyphs: GLYPHS,
          });
        } catch {
          return;
        }
        const f = field;
        f.start()
          .then(() => {
            if (reducedMotion) f.set(1, 0, true);
            else {
              f.set(0, 0, true);
              requestAnimationFrame(() => f.set(1, 0));
            }
          })
          .catch(() => {});
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    io.observe(c);
    return () => {
      io.disconnect();
      field?.destroy();
    };
  }, [spec, reducedMotion]);
  return (
    <p className="x-mini-year">
      <span className="sr-only">{label}</span>
      <canvas ref={ref} className="x-mini-canvas" aria-hidden="true" />
    </p>
  );
}

/* ------------------------------------------------------------ journey */

export default function Journey() {
  const { reducedMotion, introPlaying } = usePortfolio();
  const [stage, setStage] = useState(true);
  const sec = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const overlay = useRef<HTMLCanvasElement>(null);
  const chapterBox = useRef<HTMLDivElement>(null);
  const filmBox = useRef<HTMLDivElement>(null);
  const dots = useRef<ChapterDots | null>(null);
  const intro = useRef(introPlaying);
  useEffect(() => {
    intro.current = introPlaying;
  }, [introPlaying]);
  const chapters = useRef<(HTMLElement | null)[]>([]);
  const trigger = useRef<ScrollTrigger | null>(null);
  const target = useRef(0);
  const [chap, setChap] = useState(0);
  const [film, setFilm] = useState(false);
  const [narrow, setNarrow] = useState(false);
  const layout = useRef(LAYOUTS.wide);
  useLayoutEffect(() => {
    const mq = window.matchMedia(NARROW);
    const apply = () => {
      setNarrow(mq.matches);
      layout.current = mq.matches ? LAYOUTS.narrow : LAYOUTS.wide;
    };
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  // stacked layout on small/short screens and for reduced motion
  useLayoutEffect(() => {
    const mq = window.matchMedia("(max-width: 720px), (max-height: 540px)");
    const apply = () => setStage(!reducedMotion && !mq.matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [reducedMotion]);

  const applyText = useCallback((b: number, t: number) => {
    // past "now" every dot pours into the film and it grows to fill the stage
    const f = clamp01(t - LAST);
    const tc = Math.min(t, LAST);
    const st = sec.current?.style;
    st?.setProperty("--film", f.toFixed(4));
    st?.setProperty("--grow", smooth(f).toFixed(4));
    const now = chapterAlpha(LAST, b, tc, LAST);
    st?.setProperty("--now", now.toFixed(4));
    setFilm(now > 0.6);
    chapters.current.forEach((el, k) => {
      if (!el) return;
      const a = chapterAlpha(k, b, tc, LAST);
      el.style.setProperty("--a", a.toFixed(4));
      el.dataset.on = a > 0.3 ? "1" : "0";
    });
    dots.current?.update(b, tc);
  }, []);

  /** scroll position at which chapter k rests */
  const chapterY = (k: number) => {
    const st = trigger.current;
    if (!st) return null;
    const vh = window.innerHeight;
    const R = st.end - st.start - vh;
    return Math.round(st.start + vh + (R * k) / STEPS);
  };

  useEffect(() => {
    const el = sec.current;
    const cv = canvas.current;
    if (!stage || !el) {
      chapters.current.forEach((c) => {
        c?.style.removeProperty("--a");
        if (c) delete c.dataset.on;
      });
      return;
    }
    gsap.registerPlugin(ScrollTrigger);
    let field: YearField | null = null;
    try {
      if (cv)
        field = new YearField(cv, {
          years: YEARS,
          count: 4200,
          glyphs: GLYPHS,
          onFrame: applyText,
          // each year in its own spot on the full-stage canvas: the dots travel between them
          boxes: (W, H) =>
            layout.current.map(({ year: [x, y] }) => {
              const w = W * 0.22;
              const h = Math.min(H * 0.15, w * 0.5);
              return { x: (x / 100) * W - w / 2, y: (y / 100) * H, w, h };
            }),
          // past "now": every dot pours into the film's small spot
          sink: (W, H) => smallFilm(layout.current, W, H),
        });
    } catch {
      field = null;
    }
    // the chapter text is carried by one persistent set of dots
    const box = chapterBox.current;
    let cd: ChapterDots | null = null;
    let lastBT: [number, number] = [0, 0];
    if (box) {
      cd = new ChapterDots(
        box,
        chapters.current.filter((c): c is HTMLElement => !!c),
      );
      dots.current = cd;
    }
    const measure = () => {
      cd?.measure()
        .then(() => cd?.update(...lastBT))
        .catch(() => {});
    };
    measure();
    let measureTimer = 0;
    const boxRo =
      cd && box
        ? new ResizeObserver(() => {
            clearTimeout(measureTimer);
            measureTimer = window.setTimeout(() => {
              measure();
            }, 200);
          })
        : null;
    let ready = false;
    let lastS: number | null = null;
    const update = (self: ScrollTrigger) => {
      const vh = window.innerHeight;
      const s = self.scroll() - self.start;
      const R = Math.max(1, self.end - self.start - vh);
      const b = clamp01((s - vh * 0.12) / (vh * 0.82));
      const t = chapterAt((s - vh) / R);
      target.current = t;
      setChap(Math.round(t));
      lastBT = [b, t];
      // a jump (loop back to the top, anchor link) snaps instead of replaying
      const jump = lastS !== null && Math.abs(s - lastS) > vh * 1.2;
      lastS = s;
      if (field && ready) field.set(b, t, jump);
      else applyText(b, t);
    };
    const st = ScrollTrigger.create({
      trigger: el,
      start: "top bottom",
      end: "bottom bottom",
      // let go between two years and it carries on the way you scrolled to
      // the next one (a tiny nudge springs back)
      snap: {
        snapTo: (v: number, self?: ScrollTrigger) => {
          if (!self) return v;
          const vh = window.innerHeight;
          const total = self.end - self.start;
          const R = total - vh;
          const s = v * total;
          if (R <= 0 || s >= total) return v;
          // arrival ⇄ first year: a small scroll carries on to the next stop
          if (s < vh) {
            const down = self.direction > 0;
            return down ? (s > vh * 0.06 ? vh / total : 0) : s > vh * 0.94 ? vh / total : 0;
          }
          const raw = clamp01((s - vh) / R) * STEPS;
          const k0 = Math.floor(raw);
          const f = raw - k0;
          const k = self.direction > 0 ? (f > 0.06 ? k0 + 1 : k0) : f < 0.94 ? k0 : k0 + 1;
          return (vh + (R * Math.min(STEPS, k)) / STEPS) / total;
        },
        ...SNAP_FEEL,
      },
      onUpdate: update,
      onRefresh: update,
    });
    trigger.current = st;
    update(st);
    // face → year hand-off: the arrival portrait's dots travel into the
    // first year; the copy's dots become the first chapter's text
    const arrival = document.getElementById("top");
    const ov = overlay.current;
    let src: HandoffSource | null = null;
    let alive = true;
    let buildTimer = 0;
    const onState = (b: number, active: boolean) => {
      if (!src) return;
      const hide = active || b > 0.0005;
      src.portrait.style.visibility = hide ? "hidden" : "";
      const op = hide ? (1 - smooth(clamp01(b / 0.05))).toFixed(3) : "";
      src.copy.forEach((e) => (e.style.opacity = op));
    };
    const restore = () => {
      if (!src) return;
      src.portrait.style.visibility = "";
      src.copy.forEach((e) => (e.style.opacity = ""));
    };
    const buildSource = () => {
      clearTimeout(buildTimer);
      buildTimer = window.setTimeout(() => {
        if (!alive || !field || !arrival || !ov) return;
        if (intro.current) {
          buildSource();
          return;
        }
        buildHandoffSource(arrival, 4200)
          .then((h) => {
            if (!alive || !field) return;
            restore();
            src = h;
            field.setHandoff(h, ov, onState);
            return cd?.setSource(arrival);
          })
          .catch(() => {});
      }, 300);
    };
    const ro = arrival ? new ResizeObserver(buildSource) : null;
    field
      ?.start()
      .then(() => {
        ready = true;
        update(st);
        if (arrival) ro?.observe(arrival);
        if (box) boxRo?.observe(box);
      })
      .catch(() => {});
    return () => {
      alive = false;
      clearTimeout(buildTimer);
      clearTimeout(measureTimer);
      ro?.disconnect();
      boxRo?.disconnect();
      cd?.destroy();
      dots.current = null;
      st.kill();
      trigger.current = null;
      field?.destroy();
      restore();
      if (ov) ov.style.display = "none";
    };
  }, [stage, applyText]);

  // keyboard focus inside a chapter that isn't showing brings it forward
  const onFocus = (k: number) => () => {
    if (!stage || Math.round(target.current) === k) return;
    const y = chapterY(k);
    if (y !== null) window.scrollTo({ top: y, behavior: "instant" as ScrollBehavior });
  };

  const L = narrow ? LAYOUTS.narrow : LAYOUTS.wide;

  return (
    <section
      id="journey"
      ref={sec}
      data-map="middle"
      className={`x-journey ${stage ? "is-stage" : "is-stack"}${film ? " is-film" : ""}`}
      aria-labelledby="journey-title"
    >
      <h2 id="journey-title" className="sr-only">
        How I got here
      </h2>
      {stage ? <canvas ref={overlay} className="x-handoff" aria-hidden="true" /> : null}
      <div className="x-j-stage">
        {stage ? (
          <div className="x-j-year" aria-hidden="true">
            <canvas ref={canvas} className="x-j-canvas" />
          </div>
        ) : null}

        <div className="x-j-chapters" ref={chapterBox}>
          {CHAPTERS.map((c, i) => {
            const j = journey[i];
            if (!j) return null;
            const parts = sentences(j.text);
            const main = c.asideFrom ? parts.slice(0, -1) : parts;
            const aside = c.asideFrom ? parts.slice(-1) : [];
            return (
              <article
                key={c.id}
                id={c.id}
                className="x-chapter"
                style={
                  stage
                    ? ({ ...pos(L[i].text), "--nx": L[LAST].text[0], "--d": Math.max(0, LAST - 1 - i) * 0.12 } as CSSProperties)
                    : undefined
                }
                ref={(node) => {
                  chapters.current[i] = node;
                }}
                onFocus={onFocus(i)}
                aria-labelledby={`${c.id}-h`}
              >
                {stage ? <p className="sr-only">{j.year}</p> : <MiniYear spec={c.year} label={j.year} />}
                <span className="rule-accent" aria-hidden="true" />
                <ChapterHeading id={`${c.id}-h`} lines={c.lines} hidden={stage} />
                {/* on the stage the film stands under "now" in place of its words */}
                <p className={stage && i === LAST ? "sr-only" : "x-chapter-text"}>{main.join(" ")}</p>
                {aside.length ? (
                  <>
                    <span className="x-rule-sm" aria-hidden="true" />
                    <p className="x-chapter-aside">{aside.join(" ")}</p>
                  </>
                ) : null}
                <Links links={c.links} />
              </article>
            );
          })}
        </div>


        {/* small under "now"; scrolling on, the dots pour into it and it fills the stage */}
        <div
          className="x-j-film"
          ref={filmBox}
          inert={stage && !film}
          style={stage ? ({ "--fx": L[LAST].text[0], "--fy": L[LAST].text[1] } as CSSProperties) : undefined}
        >
          {lifeVideo.status === "ready" ? (
            <LifeVideo video={lifeVideo} />
          ) : (
            <figure className="x-j-film-soon">
              <div className="x-j-film-view">
                <span className="x-j-film-play" aria-hidden="true">
                  ▶
                </span>
              </div>
              <figcaption>
                <b>The film · 2025–2026</b>
                <small>Coming soon</small>
              </figcaption>
            </figure>
          )}
        </div>
      </div>
    </section>
  );
}
