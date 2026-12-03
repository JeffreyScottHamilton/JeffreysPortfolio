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

/** the shared feel: an unhurried glide after letting go, eased to a soft, firm stop */
export const SNAP_FEEL = {
  duration: { min: 1, max: 1.8 },
  delay: 0.1,
  ease: "power2.inOut",
} as const;

/** the long set pieces (the Work hero ⇄ board morph) glide slower still */
export const SNAP_SLOW = { ...SNAP_FEEL, duration: { min: 1.6, max: 2.6 } } as const;
