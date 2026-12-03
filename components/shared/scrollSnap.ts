import type { ScrollTrigger } from "gsap/ScrollTrigger";

/**
 * Direction snap for a two-stop ScrollTrigger (0 ⇄ 1): once you have moved
 * `nudge` away from where you were resting, letting go carries on the way you
 * last scrolled and settles on the next stop, so the page never rests half-way.
 * `nudge` can differ per direction ([forward, back]).
 */
export function directionSnap(nudge: number | [number, number] = 0.03) {
  const [fwd, back] = typeof nudge === "number" ? [nudge, nudge] : nudge;
  return (p: number, self?: ScrollTrigger) => {
    if (p <= 0 || p >= 1) return p;
    if ((self?.direction ?? 1) > 0) return p > fwd ? 1 : 0;
    return p < 1 - back ? 0 : 1;
  };
}

/** the shared feel: a quick start after letting go, eased to a firm stop */
export const SNAP_FEEL = {
  duration: { min: 0.45, max: 1 },
  delay: 0.06,
  ease: "power3.inOut",
} as const;
