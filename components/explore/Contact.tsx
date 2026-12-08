"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { usePortfolio } from "@/components/shared/context";
import ContactList from "@/components/shared/ContactList";
import { DotMorph, norm, play } from "@/components/shared/dotText";
import { inertia } from "@/components/shared/inertia";
import { directionSnap, SNAP_FEEL } from "@/components/shared/scrollSnap";
import Arrival from "./Arrival";
import { LatticeMorph, type Rect } from "./latticeMorph";

/** contact copy (forms from dots on arrival, dissolves into the reprise) */
const CONTACT_TEXT =
  ".x-c-title, .x-contact-copy > .rule-accent, .x-contact-list li";
/** the opening's copy in the reprise (forms from the contact's dots) */
const OPENING_TEXT =
  ".x-arrival-replica .x-arrival-title, .x-arrival-replica .x-arrival-support, .x-arrival-replica .x-start";
/** the end of the journey above: its last chapter's copy becomes the contact copy */
const LAST_CHAPTER =
  ".x-chapter:last-of-type > .rule-accent, .x-chapter:last-of-type h3 > [aria-hidden], .x-chapter:last-of-type .x-chapter-text, .x-chapter:last-of-type .x-rule-sm, .x-chapter:last-of-type .x-chapter-aside";
/** scrub window of the contact → opening morph */
const SWAP: [number, number] = [0.06, 0.86];
/** phones: no scroll scrubs — the copy forms from dots on a short clock */
const PHONE = "(max-width: 720px)";
const FORM_MS = 1100;

/** an <img> drawn object-fit: cover (at its object-position) into a rect */
function drawCover(g: CanvasRenderingContext2D, img: HTMLImageElement, r: Rect) {
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  if (!iw || !ih) return;
  const [px, py] = getComputedStyle(img).objectPosition.split(" ").map((v) => (v.endsWith("%") ? parseFloat(v) / 100 : 0.5));
  const k = Math.max(r.w / iw, r.h / ih);
  const sw = r.w / k;
  const sh = r.h / k;
  g.filter = getComputedStyle(img).filter || "none";
  g.drawImage(img, (iw - sw) * (px ?? 0.5), (ih - sh) * (py ?? 0.5), sw, sh, r.x, r.y, r.w, r.h);
  g.filter = "none";
}

export default function Contact() {
  const { reducedMotion, hydrated } = usePortfolio();
  const run = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const section = useRef<HTMLElement>(null);
  const [phone, setPhone] = useState(false);

  useLayoutEffect(() => {
    const mq = window.matchMedia(PHONE);
    const apply = () => setPhone(mq.matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  // The loop needs the reprise to sit exactly on the viewport at max scroll.
  // Sub-pixel section heights (dvh multiples, wrapped text) would leave it
  // half a pixel off, so pad the section so the document ends on a whole pixel.
  useEffect(() => {
    const sec = section.current;
    const el = run.current;
    const main = sec?.closest("main");
    if (!sec || !el || !main) return;
    const snap = () => {
      sec.style.paddingTop = "0px";
      const end = el.getBoundingClientRect().bottom + window.scrollY;
      const frac = end - Math.floor(end);
      sec.style.paddingTop =
        frac > 0.01 && frac < 0.99 ? `${(1 - frac).toFixed(3)}px` : "0px";
    };
    snap();
    const ro = new ResizeObserver(snap);
    ro.observe(main);
    return () => {
      ro.disconnect();
      sec.style.removeProperty("padding-top");
    };
  }, []);

  // Phones: contact copy, then the opening as the last screen (stacked, no
  // pin). The copy forms from dots once it is well in view and is fully
  // formed at rest; leaving the screen resets it for the next visit.
  useEffect(() => {
    const st = stage.current;
    if (!phone || !st || reducedMotion || !hydrated) return;
    const copy = [...st.querySelectorAll<HTMLElement>(CONTACT_TEXT)];
    const box = st.querySelector<HTMLElement>(".x-contact-copy");
    if (!copy.length || !box) return;
    const form = new DotMorph({ from: { scatter: 120 }, to: { text: copy }, anchor: st, salt: 51 });
    let state: "idle" | "playing" | "done" = "idle";
    let p = 0;
    let stop: (() => void) | null = null;
    const draw = (v: number) => {
      p = v;
      form.update(v);
    };
    form.measure().then(() => form.update(p));
    draw(0);
    const io = new IntersectionObserver(
      (es) => {
        const e = es[es.length - 1];
        if (!e) return;
        if (e.intersectionRatio >= 0.45 && state === "idle") {
          state = "playing";
          stop = play(FORM_MS, draw, () => {
            state = "done";
            stop = null;
          });
        } else if (!e.isIntersecting && state !== "idle") {
          stop?.();
          stop = null;
          state = "idle";
          draw(0);
        }
      },
      { threshold: [0, 0.45] },
    );
    io.observe(box);
    return () => {
      io.disconnect();
      stop?.();
      form.destroy();
    };
  }, [phone, reducedMotion, hydrated]);

  useEffect(() => {
    const el = run.current;
    const st = stage.current;
    if (!el || !st || reducedMotion || !hydrated || phone) return;
    gsap.registerPlugin(ScrollTrigger);
    const sec = section.current!;
    const copy = [...st.querySelectorAll<HTMLElement>(CONTACT_TEXT)];
    // arrival: the journey's last chapter dissolves and its dots form the
    // contact copy (unless the film already replaced it: then loose dots);
    // the film's poster above turns into dots that build the head
    const journey = sec.previousElementSibling as HTMLElement | null;
    const above =
      journey && !journey.classList.contains("is-stage")
        ? [...journey.querySelectorAll<HTMLElement>(LAST_CHAPTER)].filter((e) => e.getClientRects().length)
        : [];
    const photo = journey?.querySelector<HTMLElement>(".photo-wave-view");
    const head = st.querySelector<HTMLElement>(".x-reprise .x-arrival-portrait");
    const form = new DotMorph({
      from: above.length ? { text: above, hide: true } : { scatter: 160 },
      to: { text: copy },
      anchor: st,
      salt: 51,
    });
    // the film becomes the head in the Work hero's style: one still dot
    // grid, each dot resizing from the film to the face, top to bottom
    const filmEl = journey?.querySelector<HTMLElement>(".x-j-film > *") ?? null;
    const frame = journey?.querySelector<HTMLElement>(".x-j-film-view") ?? null;
    const headCv = head?.querySelector<HTMLCanvasElement>("canvas") ?? null;
    const scrollAt = () => {
      const top = sec.getBoundingClientRect().top + scrollY;
      return { s0: top - innerHeight, s1: top };
    };
    const face =
      (photo || frame) && head && headCv
        ? new LatticeMorph({
            a: () => {
              const { s0 } = scrollAt();
              const img = photo?.querySelector("img");
              const el = img ?? frame;
              if (!el) return null;
              const r = el.getBoundingClientRect();
              if (r.width < 8) return null;
              const rect = { x: r.left, y: r.top + Math.max(0, scrollY - s0), w: r.width, h: r.height };
              if (img) return { rect, draw: (g) => drawCover(g, img, rect) };
              const cs = getComputedStyle(frame!);
              const play = frame!.querySelector<HTMLElement>(".x-j-film-play");
              const pr = play?.getBoundingClientRect();
              const pc = play ? getComputedStyle(play).backgroundColor : "";
              return {
                rect,
                draw: (g) => {
                  g.strokeStyle = cs.borderTopColor;
                  g.lineWidth = parseFloat(cs.borderTopWidth) || 2;
                  g.beginPath();
                  g.roundRect(rect.x + 1, rect.y + 1, rect.w - 2, rect.h - 2, parseFloat(cs.borderTopLeftRadius) || 0);
                  g.stroke();
                  if (pr?.width) {
                    g.fillStyle = pc;
                    g.beginPath();
                    g.arc(pr.left + pr.width / 2, rect.y + (pr.top - r.top) + pr.height / 2, pr.width / 2, 0, Math.PI * 2);
                    g.fill();
                  }
                },
              };
            },
            b: () => {
              const { s1 } = scrollAt();
              const r = headCv.getBoundingClientRect();
              if (r.width < 8) return null;
              const rect = { x: r.left, y: r.top - Math.max(0, s1 - scrollY), w: r.width, h: r.height };
              return { rect, draw: (g) => g.drawImage(headCv, rect.x, rect.y, rect.w, rect.h) };
            },
            fadeA: filmEl,
            fadeB: head,
          })
        : null;
    // exit: its dots travel and re-form as the opening's copy (the reprise)
    const swap = new DotMorph({
      from: { text: copy, hide: true },
      to: { text: [...st.querySelectorAll<HTMLElement>(OPENING_TEXT)] },
      anchor: st,
      salt: 53,
    });
    let pIn = 0;
    let pOut = 0;
    const draw = () => {
      // (once the exit has begun the arrival is complete, however fast the scroll)
      form.update(pOut > 0 ? 1 : pIn);
      face?.update(pOut > 0 ? 1 : norm(pIn, 0, 0.92));
      swap.update(norm(pOut, ...SWAP));
    };
    // the arrival's two sides only sit still relative to each other once the
    // journey's pin has released (this window): measure them in it
    const measureIn = () => {
      form.measure().then(draw);
      face?.measure();
      draw();
    };
    const remeasure = () => {
      measureIn();
      swap.measure().then(draw);
    };
    // both follow the scroll with the shared deceleration (the opening's);
    // the shell's loop jump waits until the exit has landed (data-loop-hold)
    const end = st.querySelector<HTMLElement>("[data-loop-end]");
    let tl: gsap.core.Timeline | null = null;
    const vIn = inertia(
      (p) => {
        pIn = p;
        draw();
      },
      { snap: 1 },
    );
    const vOut = inertia((p) => {
      pOut = p;
      tl?.progress(p);
      draw();
      // (the reprise is fully formed well before p = 1)
      if (p < 0.92) end?.setAttribute("data-loop-hold", "");
      else end?.removeAttribute("data-loop-hold");
    });
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: sec,
        start: "top bottom",
        end: "top top",
        // last year ⇄ contact: letting go part-way carries on and settles
        snap: { snapTo: directionSnap(0.06), ...SNAP_FEEL },
        onToggle: (s) => {
          if (s.isActive) measureIn();
        },
        onUpdate: (s) => vIn.follow(s.progress),
        onRefresh: (s) => vIn.jump(s.progress),
        onLeave: () => vIn.follow(1),
        onLeaveBack: () => vIn.follow(0),
      });
      tl = gsap.timeline({ paused: true, defaults: { ease: "none" } });
      // the copy is carried by dots; the timeline only sets the pin's length
      tl.to({}, { duration: 1 });
      ScrollTrigger.create({
        trigger: el,
        start: "top top",
        end: "bottom bottom",
        // let go past the start and it finishes the reprise (and the loop)
        snap: { snapTo: directionSnap([0.08, 0.03]), ...SNAP_FEEL },
        onUpdate: (s) => vOut.follow(s.progress),
        onRefresh: (s) => {
          remeasure();
          vOut.jump(s.progress);
        },
      });
    }, st);
    draw();
    remeasure();
    return () => {
      vIn.stop();
      vOut.stop();
      end?.removeAttribute("data-loop-hold");
      ctx.revert();
      form.destroy();
      face?.destroy();
      swap.destroy();
    };
  }, [reducedMotion, hydrated, phone]);

  return (
    <section
      ref={section}
      id="contact"
      data-map="contact"
      className={`x-contact${reducedMotion ? " is-static" : ""}${phone ? " is-phone" : ""}`}
      aria-labelledby="contact-title"
    >
      <div className="x-contact-run" ref={run}>
        <div className="x-contact-stage" ref={stage}>
          {/* Reprise: the opening, frame-identical to scrollY 0. Its portrait
              doubles as the contact portrait; its copy re-forms at the end. */}
          <div className="x-reprise" data-loop-end>
            <Arrival replica />
          </div>
          <div className="x-contact-main">
            <div className="x-contact-copy">
              <h2 id="contact-title" className="x-c-title">
                <span className="sr-only">Let’s work together.</span>
                <span aria-hidden="true">
                  <span className="x-line">Let’s work</span>
                  <span className="x-line">
                    together<span className="dot-accent">.</span>
                  </span>
                </span>
              </h2>
              <span className="rule-accent" aria-hidden="true" />
              <ContactList className="x-contact-list" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
