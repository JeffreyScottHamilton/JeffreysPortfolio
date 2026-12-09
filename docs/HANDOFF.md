# Handoff — 2026-11-16 (session 5)

<!-- ult: branch=claude/elegant-gauss-vfguxm -->

## Goal
Jeffrey Hamilton portfolio (Next 16 + GSAP + canvas/WebGL halftone). Two modes: Work (dark) and About (light, internal id 'explore'). Iterate on owner's visual feedback.

## Decisions (with why)
- Text never fades/slides: all text enters/leaves via dots — components/shared/dotText.ts (DotMorph, play)
- Work hero→board (HalftoneMorph.ts, driven from WorkMode.tsx): hero copy dissolves into dots that fly into the **Plainkit** card (DotMorph `to: { points: morph.cardPoints() }`, re-aimed via `onBuilt`); the face's lattice becomes **Bedulo**; Plainkit's lattice dots grow in on a front from the copy (PK0 0.625 → p ≈ 0.22–0.40). absorb.ts only pulls certificates/experience into the face (p 0–0.08). TextDots.ts forms board text from dots.
- Hero timeline (HalftoneMorph consts + header): morph 0.04–0.40, resolve 0.40–0.52, glide 0.52–0.64, rows 0.66–0.95. Pin `innerHeight * 1.7` (was 2.6) in WorkMode.tsx.
- Hero inertia: WorkMode.tsx follows pin progress with an exponential approach (TAU 0.35 s); jumps > 0.6 (loop to top, focus jump, refresh) snap so the loop never plays backwards.
- Pointer stir (HalftoneMorph shader `stir()` + TextDots `Wake`): radial parting only, STIR_R 70, STIR_MAX 12, STIR_CAP 8, STIR_TAU 200 ms; per-frame offset so dots settle back. Portrait fluid (lib/portrait-engine.ts) left as is.
- Loop end (Finale.ts): head glides onto the opening head first (q 0.05–0.45), portraits swap only once aligned (0.45–0.56), then "Let's build something useful." re-forms as "Jeffrey Hamilton" (0.50–0.92), rest of hero 0.56–1. Portfolio.tsx jumps to top at page bottom ([data-loop-end]); end frame must match the opening.
- Mode switch always restarts at top (dot-dissolve ModeSweep + short intro replay); first-visit intro ~3 s
- Portrait: lib/halftone.ts (static dots, computeLayout head mapping), lib/portrait-engine.ts + lib/fluid.ts
- About: yearField.ts, chapterDots.ts, handoff.ts, PhotoWave.tsx. Photo click (or hidden "Next photo" button) advances now; one-time hint "Click/Tap the photo for the next one →" forms from dots when first in view, dissolves on first click (localStorage `photo-wave-hint-seen`).
- Content: content/portfolio.ts (15 projects, 11 certificates). Bulletin and SignalSurf now have owner-supplied previews (public/previews/bulletin.png, signalsurf.png); SignalSurf is "built" (no live URL yet, title not linked).
- Owner preferences: no videos/screenshot sheets unless asked; short reports; one helper at a time; save tokens

## Changed files
- Session 4 (branch claude/wonderful-volta-apox1j): components/work/{Finale.ts,WorkMode.tsx,absorb.ts,HalftoneMorph.ts}, components/shared/{dotText.ts,inertia.ts}, components/explore/{Contact.tsx,yearField.ts}, components/Portfolio.tsx, styles/work.css

## Evidence (commands run, exit codes)
- Session 4 final: `npm run build` exit 0; playwright 16/16 passed
- Session 3 final: `npm run build` exit 0; `CHROMIUM_PATH=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome npx playwright test --trace off` → 16/16 passed
- Fresh container needs `npm ci` first (next not found otherwise). Kill stale `next start` before re-probing after a rebuild (old server serves 404 CSS).
- Certificate test (`certificate: click opens it…`) is flaky independent of session-3 changes: 1/6 fails on pre-change code; orbiting button moves between boundingBox and click.

## Session 5 (branch claude/elegant-gauss-vfguxm)
- Intro rebuilt (Portfolio.tsx, introDots.ts, globals.css, INTRO in context.tsx, ~2.35 s): a red seed dot pulses in at the title's centre; the name bursts out of it (title morph pre-measured so it fires on the cue) while the seed glides into the accent rule (`data-intro="rule"` on .wk-rule, hidden until it lands); the support copy pours out of the name's baseline. The page stays covered until the name has formed. Drifting FIELD_DOTS removed.
- Hero hold + scroll snap (WorkMode.tsx): the first HOLD = 0.14 of the pin keeps the hero untouched (pin lengthened to 1.7/(1-HOLD) vh so the morph keeps its length); ScrollTrigger snap: inside the hold → back to the hero, past it → finishes in the scroll direction (hero ⇄ board).
- Favicon: app/icon.svg is now a dot-matrix "JH" + red dot (legible at 16 px).
- Gallery: 8 new owner photos in public/media (classroom, nerf-war, IMG_9432, watermelon, colonial, IMG_2254, hot-tub-night, IMG_9737), HEIC converted with pillow-heif; 19 photos total.
- Evidence: `npm run build` exit 0; playwright 16/16 passed.

- About ending (Contact.tsx): arrival window is now "top bottom" → "top top" (starts as the journey's pin releases). The last chapter's copy + photo caption/hint dissolve (hide) and their dots form "Still curious" (LAST_CHAPTER); the current photo becomes coloured halftone dots that build the reprise portrait (new DotMorph side `{ picture, pick }` in dotText.ts: samples an <img> (cover-fit) or <canvas>, two-pass pitch so kept dots fill maxDots; face morph maxDots 16000). Contact run 220 → 165dvh, SWAP [0.06, 0.86], exit pin snaps (past 0.08 → finishes, loop jumps); loop hold releases at p ≥ 0.92. One wheel notch at "Still curious" → back at the top in ~2 s.

## Next unfinished step (session 4, still awaiting owner review)
Session 4 did items 1–3 of the owner's 2026-11-16 feedback (awaiting owner review):

1. Loop end size: the Finale glide scaled the contact portrait (×0.79–0.97
   depending on viewport), shrinking its dots. Finale.measure now gives the
   contact portrait the hero portrait's box (same bottom-centre), so the glide
   is a pure whole-pixel translation at scale 1 (checked 1280×720 … 1920×1080).
2. Icons → dots: Absorb is gone. Hero icons (`.wk-selected > svg`,
   `.wk-cert-btn`) are a DotMorph into the face (p 0–0.08); contact link icons
   join Finale's tOut, reprise icons join tIn. dotText samples an svg passed
   directly and draws small framed boxes' borders as dots.
3. Shared deceleration: components/shared/inertia.ts (TAU 0.35 s, snap on big
   jumps) drives the hero pin, contact arrival, Finale pin and About contact
   (arrival + exit timeline, was scrub 0.4); yearField's default tau = TAU
   (chapter dots / handoff follow it). The loop jump waits for the reprise to
   land: `data-loop-hold` on [data-loop-end] (Portfolio.tsx).

Owner follow-up (same day): ending too long, face moved/grew, icons went
into the face. Now: Finale has no face detour. Two DotMorphs over the whole
pin, title→title and rest of contact (text + link icons)→rest of opening
(text + icons), all at once. The contact portrait sits in the hero portrait's
exact box (desktop: zero motion; phones: same size, slides up 0–0.5, then
swaps). Finale pin 0.7→0.45×innerHeight. Loop test threshold 2000→1500 px
(page is shorter).

Cursor (owner: "swirl everywhere"): components/shared/swirl.ts is one
viewport-wide fluid (lib/fluid.ts, portrait's stroke constants) fed by the
mouse; swirl.at(x, y) = soft-capped displacement (SWIRL_T 0.05 s, cap 10 px),
swirl.on(fn) redraws subscribers while it moves. Used by the HalftoneMorph
shader (field uploaded as a texture, replaces the radial stir), TextDots
(replaces Wake), DotMorph, chapterDots and yearField. Portrait engine keeps
its own fluid (same feel). SignalSurf now links to https://signal-surf.vercel.app/.
Certificate test de-flaked (waits for the intro to settle; 6/6).

Later / optional: hero pin length & TAU tuning; Bedulo lands slightly before
Plainkit; 

## Open questions
- Morph canvas looks ~15% brighter/softer than the live portrait at hand-off — owner to judge
- Finale portrait sizes probed at 5 desktop sizes; phones not re-checked visually

### Session 5b
- Work hero hold/snap slowed: snap duration 2.4–3.2 s, `sine.inOut` (WorkMode.tsx) so the copy visibly flies into the board.
- Ultimatum preview retaken from the repo's `main` branch (v0.3.0). Note: GitHub's *default* branch is still `claude/vigilant-hamilton-mit6dq` (0.2.6) — switch it to `main` in GitHub settings.
- Added `.claude/settings.json` with `CLAUDE_CODE_AUTO_COMPACT_WINDOW=200000` (Ultimatum's recommended auto-compact window).
- Contact (Work) no longer repeats "Provo, Utah" — rule then icons. The end reprise still matches the hero (loop must be pixel-identical).
- Hero pin: snap only at the ends (HOLD 0.1 springs back; last 8% finishes); the morph is scrubbed over 2.8 vh, no auto-play.
- Portrait glyphs/letters and floating characters are now code symbols (GLYPHS in context.tsx, LETTERS in lib/halftone.ts, SPARSE in HeroScene/Contact).
- Intro is now "compile" (Portfolio.tsx intro effect, INTRO/INTRO_CODE/TYPE_* in context.tsx, .intro-code/.intro-seed.is-caret in globals.css): a red caret types `new Developer("Jeffrey Hamilton");`, the typed line is the dot source for the title (IntroDots Beat.buildAt measures it once typed), the caret glides into the accent rule, and the `.wk-float` symbols spray out of the line at the portrait cue. Pre-hydration, `main` is hidden on intro boots (no ribbon flash).
- Intro v2: the code line is typed centred on screen (slower, ~4.6 s total, INTRO in context.tsx) and its dots fly up into the title; the Work/About tabs (`data-intro="nav"` in Header.tsx) form from dots on a third IntroDots beat (`form(..., nav)`), hidden by CSS until then except on mode switches. `.wk-float` symbols drift on a CSS loop (`translate`/`rotate`, vars from components/work/floatStyle.ts — deterministic per index so hero and reprise stay in lockstep; off for reduced motion).
- Removed all loose floating characters: the `.wk-float` symbols (hero + contact, their intro spray and drift, floatStyle.ts) and the portrait's ring of loose letters (halftone `letters` is now always empty; the glyph cells inside the face stay).
- About (explore) is now dark like Work: same night tokens in globals.css, portraits/halftones built with tone "dark", photo frame bg --night-2, mode sweep always fills night (ModeSweep lost `toLight`). The ivory tokens remain only for Work's paper-like accents.

### Work finale: hold + snap
The finale pin (WorkMode.tsx) is now `FIN_VH` = 1.0 viewport heights long. For the first 40% (`FIN_HOLD`) the contact stays solid; after that the rearrange into the hero reprise runs (`Finale.update(norm(q, FIN_HOLD, 1))`). The pin snaps: if you let go before `FIN_SNAP` (40% of the way into the morph), it springs back to the solid contact; past that point it finishes into the reprise. The pin still ends at the document bottom, so the loop jump is unchanged.

### SatelliteSpy added (project 13)
I added SatelliteSpy (https://satellitespy.vercel.app/) to content/portfolio.ts. Its screenshot is the one you supplied, saved as public/previews/satellitespy.png. The board's rows now take their per-column count from the project count: `--rows` is set in Projects.tsx and the second column's first row gets `.is-col-top`. With 11 rows below the featured pair, the board is laid out 6 + 5.

### Skill Stacks added (project 14)
Skill Stacks (https://skill-stack-sigma.vercel.app/) is in content/portfolio.ts. Its screenshot is owner-supplied: public/previews/skillstacks.png, with the strip focused at 50% 12%. The board is now 6 + 6.

### Fontory added (project 15)
Fontory (https://fontory.vercel.app/) is in content/portfolio.ts. Its screenshot is owner-supplied: public/previews/fontory.png, with the strip focused at 50% 22%. The board is now 7 + 6. On short desktop windows (700px tall) the rows are about 56px each. Ultimatum's card line was shortened to "Open-source skill for Claude Code." so it fits on one line. Keep card lines short: two-line descriptions spill past the row rule at that height.

### Life video slot (About)
About's photo gallery can now be replaced by one life video. The video's settings are the `lifeVideo` entry in content/media.ts. While its `status` isn't "ready", PhotoWave keeps showing, so the site works before the video exists. Once it is ready, Journey.tsx renders components/explore/LifeVideo.tsx in the same tilted frame. The frame straightens while the video plays.

To add the video:

1. Run `scripts/prepare-life-video.sh <video> [poster-second] [--mp4]` (needs ffmpeg). It writes public/media/life/:
   - an HLS stream at 360p/540p/720p with 4 s fMP4 segments (about 4.5 Mbps total across all three, so roughly 165 MB for 5 minutes);
   - poster.jpg;
   - with `--mp4`, a 540p life.mp4 fallback.
2. Set `status: "ready"`. If you made them, also set `mp4` and `captions` (public/media/life/captions.vtt).
3. For YouTube hosting instead, set `youtubeId`. Nothing loads from YouTube until the visitor presses play.

How it stays fast:
- Before play, only the poster loads: no video bytes and no player code.
- hls.js is imported only on hover or play. It uses the light build, about 115 KB gzipped.
- Apple browsers use their native HLS player. Other browsers use hls.js, capped to the frame's size (device pixel ratio counted up to 2) with a 20–40 s buffer.
- With Save-Data on, playback starts at the lowest rendition.
- The video pauses when it scrolls out of view.

Supporting changes:
- next.config.ts caches /media/life for a week and the playlists for an hour.
- tsconfig excludes public/, because video segments named `.ts` were being type-checked.
- hls-light.d.ts types the light build.
- The poster `<img>` stays inside `.photo-wave-view`, so Contact's photo → face dot morph still works.

Tests: the two gallery tests skip once the video is ready, and the life-video test (nothing loads before play; it plays; it pauses off-screen) skips until then.

## Mobile feel + speed pass (Dec 2026)
- **Previews are now `.webp`** (`public/previews/<id>.webp`, max 1600px wide, q≈82); `content/portfolio.ts` points there. Add new previews as WebP. Total 5.2 MB → 0.86 MB. Row strip images are `loading="lazy"` (otherwise React preloads every one).
- **Calmer wobble:** `DRIFT` halved in `dotText.ts` / `chapterDots.ts`, lower in `HalftoneMorph.ts`; the curl field turns at 0.4× scroll speed. Year-morph curl 0.12.
- **Longer glide:** `TAU` 0.5 s in `components/shared/inertia.ts`.
- **Snap:** desktop Journey ScrollTrigger snaps to the nearest chapter (direction-biased) after you stop; phones use CSS `scroll-snap-type: y proximity` on explore (only settles near a section, no JS on scroll).
- **Phone perf:** mini-year canvases 800 dots, cached ink colour (no `getComputedStyle` per frame), glyph font cached, settle threshold 0.002. Tighter gap before Contact on phones.
- **Cursor swirl toned down** (`components/shared/swirl.ts`): displacement `SWIRL_T` 0.022 / `SWIRL_CAP` 4.5 px (was 0.05 / 10), and the page fluid decays faster (`velocityTau` 0.28 s, `dyeTau` 1 s, curl 18). The portrait's own engine is unchanged.
- **Hero trimmed:** removed the "Browser tools. Desktop apps. Games." line and the "Selected work" text; the cue is now just a gently nudging arrow (`.wk-selected`, sr-only label). Dissolve/finale selectors updated in `WorkMode.tsx` and `Finale.ts`.

## Hero polish (beads, centring, location)
- Certificates are now beads on the dotted arc (`.wk-cert-bead`): ink dot with a thin ring; hover/focus grows it and turns it accent. Lucide icons and the drone glyph are gone. On phone all 11 sit on one dotted thread (32px-wide hit areas).
- Desktop hero copy is vertically centred (`.wk-hero` is a flex column; copy padding 104px top / 112px bottom).
- Subtitle is just "Software developer"; "Based in · Provo, Utah" is the last item in the experience strip.
- The scroll arrow (`.wk-selected`) is removed, along with its selectors in WorkMode.tsx and Finale.ts.

## Hero round 2 (threads, closer portrait, location to contact)
- Desktop ribbons rerouted: two threads start behind the portrait (`.wk-hero-field` has a radial mask over the torso, ≥1025px) and run down off the hero. The "jeffrey Hamilton" path text is gone from the hero.
- Portrait moved left (left 28% / right 16%); the certificate arc follows via `.wk-orbit { transform: translateX(-7%) }` at ≥1025px.
- Bigger beads (14px). The leader segment from "11 certificates" is removed; the label sits beside the first bead.
- Removed the "Software developer" subtitle (and `.wk-sub` from the dissolve lists). The red rule stays.
- "Provo, Utah" left the experience strip; it is now `.wk-contact-where` under the contact icons.

## Hero: certificates label and ribbon removed
- Removed the "11 certificates" label and its toggle list (CertOrbit.tsx); the beads stand alone, each still links to its certificate.
- Removed the red/white/blue ribbon threads from the hero (desktop and phone).
- Portrait moved back right (left 32%, right 12%); cert arc shifted with it (translateX(-3%)).

## Hero/contact: bigger portrait, live arc, minimal tooltip
- Contact (ending screen) ribbons removed.
- The dotted arc is now tied to the beads: CertOrbit's useFling redraws the polyline from each bead's spring offset, so it bends on magnet-hover and drag.
- Bead tooltip shows only the certificate name in a small pill (date kept in the aria-label).
- Small "Certificates" caption at the arc's left end (desktop) / above the bead row (phone); added to the hero dissolve and finale lists.
- Portrait bigger (left 30%, right 8%, top 132px, bottom 40px); arc raised 20px; name and statement larger and moved right (padding-left gutter + 3vw).

## About page cleanup (ribbons, caption, bigger hero)
- Removed the red/white/blue ribbon threads from the About page: the hero (Arrival), the year orbit with the "jeffrey, hamilton," text (Journey) and the contact ending. The contact pin timeline is now a plain 1-unit spacer (it only animated the ribbons).
- Nothing uses `components/shared/Ribbon.tsx` any more, so it and its `.ribbon` CSS in globals.css were deleted. (Work's Finale/WorkMode still query `svg.ribbon`; those queries now return nothing, which is harmless.)
- Dropped the photo caption "Lately — the last couple of years" (the `.photo-wave-label` style stays because LifeVideo uses it for the video title).
- About hero title is now `clamp(3.4rem, 8vw, 7.6rem)`, the same as Work; the name and lead lines are 15% larger.
- The dotted canvas ellipse around the year (yearField "surplus" particles) is kept: it is part of the dot animation, not a ribbon.

## About: less text
- Journey copy cut to one short line per chapter (content/portfolio.ts `journey[].text`); the small "aside" notes under each chapter are gone (all `asideFrom: 0`).
- Headings shortened: "It started with eggs." / "Making things." / "New place." / "Still creating."
- YouTube channel links are icon-only now; the channel name shows as a small pill on hover/focus, and the aria-label keeps the full name.

## Contact icons moved to the header; About opening/ending trimmed
- GitHub / Email / LinkedIn icons now sit top right in `components/shared/Header.tsx` (`.site-links` in globals.css) on both pages; they fade in after the dot intro (icons can't be drawn by DotMorph, so no `data-intro`).
- Work contact: icon row removed (`wk-contact-links` markup, CSS, Finale CONTACT_REST).
- About hero: removed "Jeffrey Hamilton / Provo, Utah" and "Start the story ↓" (`x-arrival-who`, `x-start` + CSS).
- About ending: "Still curious?" and a "Let's work together →" mailto link (keeps `x-to-work` for the dot morph).
- Tests now check the header links.

## Contact list replaces header icons (2026-12-02)
- Header is back to just Work / About (GitHub, Email, LinkedIn icons removed).
- New `components/shared/ContactList.tsx` at the end of both pages: email shown as text with a Copy button (mailto needs a mail app, so the address is visible and copyable), phone (only when `contact.phone` in `content/portfolio.ts` is set), GitHub and LinkedIn as labelled text links.
- The list items are part of the dot-morph selectors (`CONTACT_TEXT` in explore/Contact.tsx, `CONTACT_REST` in work/Finale.ts), so they dissolve into the reprise instead of staying on screen.
- Tests updated for `#contact .contact-list`.

## Board → dots → contact; plain contact links; About frame from dots

- **Work ending** (components/work/WorkMode.tsx): as the contact rises, the
  project board dissolves into dots. Its text's dots become the contact text
  (title, rule, links); its pictures' dots become the portrait. Scrubbed on
  wider screens, timed on phones. DotMorph (components/shared/dotText.ts) now
  takes several pictures in one side (budget split by area) and an optional
  `fade` list (fade a wrapper instead of the sampled elements).
- **Contact list** (components/shared/ContactList.tsx): no icons. The email is
  the main link with a small "Copy" button, the phone shows when
  `contact.phone` is set, then "GitHub · LinkedIn · YouTube" as text links.
- **"Provo, Utah"** removed from the Work contact and the page title /
  description. "Provo CAPS" and the 2023 chapter story keep it.
- **About**: the photo/video frame forms from loose dots with the first year
  (components/explore/Journey.tsx, `frameDots`). The 2022 chapter shows the
  YouTube channels as text links under a small "On YouTube" label.
- Journey text: "Then a move to Lindon, and COVID."

## Direction snapping on every scroll transition

- `components/shared/scrollSnap.ts`: `directionSnap(nudge)` + `SNAP_FEEL`. Once you move a little past a rest point and let go, the page carries on in the last scroll direction and settles on the next stop.
- Used by: Work hero ⇄ board pin (nudge 0.02), board ⇄ contact arrival (0.04), contact ⇄ reprise finale (0.16 forward so a small nudge at the contact springs back, 0.03 back), Explore contact reprise, and About chapters (6% forward / back).
- Checked with wheel nudges: 120px at the hero settles on the board (2800) and back; board → contact settles formed (3592); About steps one chapter per nudge.

## Slower, stickier snaps; About snaps everywhere

- `SNAP_FEEL` is now 1–1.8s (was 0.45–1s); the Work hero ⇄ board morph uses `SNAP_SLOW` (1.6–2.6s). Measured: hero → board ≈2.3s, board → contact ≈1.3s.
- Work: hero needs ~140px (5%) before it leaves; board ⇄ contact is one step from the board at rest (2800 at 1440×900) to the contact at rest (3700, where the finale pin starts), so there is no free zone in between.
- About: added arrival ⇄ first year (in the Journey snap) and last year ⇄ contact (Explore contact arrival trigger). Every stop now snaps: 0 → 900 → …years… → 3780 → 4680.
- The gallery test now scrolls to the first year's rest instead of `scrollIntoViewIfNeeded` (a half-way position snaps on).

## Mode switch: left/right swipe through the header tabs

- The header tabs read Work | About, so switching swipes in that direction. Going to About, the cover comes in from the right and the new page clears right → left. Going to Work, it runs left → right. `ModeSweep` takes `dir` (+1 / -1).
- Each dot has a short grow/clear window (`COVER_W`, `CLEAR_W`), so the cover reads as a moving front, not the whole grid at once. Both modes share the night tone, so a band of faint light dots rides the front of the wave to make the direction visible.
- The outgoing page's text gathers into the tab you clicked: `IntroDots.dissolve(main, ms, to)` now takes a target, here `tabSide(next)`, a small region on that tab. The new title and support text then pour out of the same tab (`form` sources). Tabs carry `data-mode`.
- While switching, the header (z 57) and the dot layer (z 56) ride above the sweep (z 55), so the dots are seen landing on and leaving the tab.
- The switch is a little calmer: `SWEEP_MS` 1100 → 1350 and `SWEEP_COVER_MS` 450 → 560.

## Mode switch: the whole page swipes as dots

Clicking Work or About now turns everything on screen into dots: the text and the pictures, including the portrait. The dots sit on a black screen.

1. The page swaps under the black while the dots hold still. This hides the cost of mounting the new mode.
2. The old dots stream off one side as the new page's dots stream in from the other, in one pan. Going to About, content moves left; going to Work, it moves right.
3. The new dots settle onto the new page's real text and portrait, the black fades out, and the dots fade into the live page.

- Everything lives in `components/shared/ModeSweep.tsx`. It captures with `sampleText(visibleTextBlocks(main))` plus `samplePictures` (now exported from `dotText.ts`) for the visible `img` and `canvas` elements. The timeline constants are at the top of the file.
- `Portfolio.tsx` only sets `data-switching`, which keeps the header above the black, and swaps the mode at `onMidpoint`. The old dissolve-into-the-tab and the intro-beat replay after a switch are gone, and so are `SWITCH_INTRO`, `SWEEP_MS` and `SWEEP_COVER_MS`.
- With reduced motion, the switch is still an instant swap.
- In headless Chromium, mounting the new mode takes 0.5–1s. During that time the dots hold as "the page made of dots" before they move.

## Faster mode swipe + stretching tab underline

- **Swipe speed** (`components/shared/ModeSweep.tsx`): shorter timeline (LIFT 150ms, old dots out 470ms, new dots in from 130ms over 560ms; whole pan ≈0.9s). The page now swaps right after the lift, while the dots hold.
- **No stale page in the dots**: after `onMidpoint()` the sweep waits (up to 2s) until `getMain()` returns the *new* `<main>` before sampling it, so the incoming dots can never be built from the old page (the Work hero top flashing in on Work→About).
- **Tab underline** (`Header.tsx`, `.mode-ink` in `globals.css`): one span under the tabs, moved with a WAAPI transform (composited, so it keeps moving while the new page mounts). On a switch the leading end stretches to the new tab, then the trailing end follows and it settles. The header marks the target tab as soon as it is clicked (`tab` state in `Portfolio.tsx`). Reduced motion: it jumps.

## Swipe as one strip, underline in step

- `ModeSweep.tsx`: the pan is one strip: the new page's dots sit just off screen on the side that mode lives on and both pages slide across together (`PAN_MS` 680ms, one ease, a small front-to-back stagger that keeps the seam open so the pages never overlap).
- The tab underline used to start on click, but the new page's mount blocks the main thread and the animation froze on its first frame (line under the old tab, new tab bold). Now the tabs hold on click and switch on `onPan`, and the underline runs for `PAN_MS`, so it moves with the swipe.

## Switching from the Work board no longer shows the hero portrait

- Cause: the swipe sampled the *container* of each visible picture, and `samplePicture` takes the first img/canvas inside it. On the Work board the visible `canvas.wk-morph` shares `.wk-stage` with the hidden hero portrait, so the hidden portrait was turned into dots and streamed across.
- Fix (`ModeSweep.tsx` capture): sample the visible picture element itself; a canvas effect with a photo beside it (the halftone `.portrait`) is sampled from that photo (`:scope > img`) so it still comes in as a clear face. `samplePicture` accepts a picture element directly (a passed img is used even when its own opacity is 0, as the portrait photo's is).

## Swipe dots match the portrait (no colour, no growing)

- The previous fix sampled the portrait's source photo, which is full colour (its grayscale is a CSS filter) and gave coarse dots, so the face arrived big and coloured, then snapped to the gray halftone.
- Now the swipe samples the picture exactly as drawn on screen (the halftone canvas; one per box, so the glow canvas on the same box is skipped). `samplePictures` takes `ground` (the page colour): a dot's size is its contrast with the page, so bright dots on black come through at full strength instead of faint.

## Spam-clicking the Work/About tabs

- `components/Portfolio.tsx`: clicks during a switch were already ignored; now there is also a 350ms rest after each switch ends (`restUntil`), so rapid clicks can't chain swipes back and forth.
- `components/shared/dotText.ts` `halftonePass`: applies the source element's CSS `filter` before sampling, so if the fallback portrait `<img>` (grayscale via CSS) gets sampled, its dots stay gray instead of coming in coloured.

## About portrait arrives at size; Fontory forms with the board; contact tidy

- **Work→About switch:** ModeSweep now waits (up to 700 ms) for every `.portrait` on the new page to be drawn (`data-ready` / `data-fallback`) before sampling it, and `halftonePass` in dotText.ts samples `object-fit: contain` images with contain math. Before, the hidden photo was sampled with cover math, so the About portrait came in too big and coarse.
- **Work hero→board:** HalftoneMorph `ROW_STEP` went from 0.024 to 0.014, so the last rows (Fontory) finish forming with the rest instead of late.
- **Contact:** removed the "Good people. New ideas." lead (kept "Let's work together"). Clicking the email copies it and shows an "Email copied" toast (`.copy-toast`, portalled to body after mount); the separate Copy button is gone. Modifier-clicks still open mail; if clipboard access fails, it falls back to mailto.
- **YouTube:** the channel list under the 2022 journey chapter was removed; both channels are now in the contact links (YouTube, VR channel). Phone renders only if `contact.phone` is set (left unset on purpose).
- Tests: contact link counts updated (5 links, 2 YouTube).

## Contact links as icons; one red line in About's contact

- ContactList: GitHub, LinkedIn, YouTube and the VR channel are now 44px icon links (inline SVG marks, a headset for the VR channel). The name shows under the icon on hover or keyboard focus (`data-tip` + `.contact-icon::after`); each link keeps a full aria-label. Applies to both Work and About.
- About contact: "Let's work together" lost its red underline, so the red rule under "Still curious?" is the only accent line there.

## VR channel out of the contact row

- The contact row is ways to reach Jeffrey: email, GitHub, LinkedIn, YouTube. The VR channel icon was removed (two YouTube icons read as a duplicate). Its URL stays in `content/portfolio.ts` as `contact.vr` if it should come back. No phone number on purpose; ContactList shows one only if `contact.phone` is set.

## Icons between the red line and the email

- ContactList order is now: icon row (GitHub, LinkedIn, YouTube; 28px marks in 44px targets), an optional `lead` line, then the email. About passes "Let's work together" as `lead`, so it reads: Still curious? / red rule / icons / Let's work together / email. Work: Let's build something useful. / red rule / icons / email.
- The hover label under each icon was dropped (it collided with the rule); names are in `title` and `aria-label`.

## About contact heading is now "Let's work together."

- `components/explore/Contact.tsx`: the heading "Still curious?" became "Let's work / together." (screen readers get one line). The "Let's work together" lead line under the icons is gone, so the section reads heading, red rule, icons, email.
- `ContactList` no longer takes a `lead` prop; its CSS (`.contact-lead`) was removed.
- Test: the phone check now looks for the email link instead of `.x-to-work`.

## About timeline redesign (stand-in photos)

- Desktop/tablet About timeline is now one layered scene instead of three columns: the dot year big in the back (`.x-j-year`), the year's photo in front of its right edge (`.x-j-frame`), the words bottom-left (`.x-j-chapters`). Layout lives in `styles/explore.css` (journey section + the ≤1024 block).
- New timeline under the header (`.x-j-line`): 2018 / 2022 / 2023 / now, red fill driven by `--jp` (set in `applyText`), fades in with `--jb`; each label jumps to its year.
- Each year shows its own photos: `journeyPhotos` in `content/media.ts` maps chapter id → gallery ids. **These are stand-ins**; swap in the real childhood photos per year. `PhotoWave` got an optional `range` prop (cycle only that slice; changing it moves to the new slice's first photo).
- At "now" a "▶ The film · 2025–2026 / Coming soon" badge shows under the frame (`.x-j-film`). Once `lifeVideo.status` is "ready", the video replaces the photos at "now" only.
- Phones / reduced motion (stacked layout) unchanged: still cycle all photos.
- Test: the gallery test now checks the 2018 set cycles and wraps.

## About: words on top, film at "now" (photos removed)

- Removed the top-left timeline, all old photos (`gallery`, `journeyPhotos`, PhotoWave.tsx and the jpgs in public/media) and the frame dots.
- Desktop/tablet stage: chapter heading + text up top, a smaller dot year (`.x-j-year`, 46vw × 34dvh) under it.
- Resting on "now" for `FILM_MS` (1.1s) adds `.is-film` to `#journey`: words and year blur/scale away, `.x-j-film` rises to fill the stage. Scrolling back reverses it. `.x-j-film` is `inert` until then.
- While `lifeVideo.status` isn't "ready" the film frame shows a "The film · 2025–2026 / Coming soon" placeholder. To go live: run scripts/prepare-life-video.sh on the file, set status "ready".
- Stacked/phone: the film sits after the last chapter.
- Contact: on stage the arrival forms from loose dots (the last chapter text is already gone); the head still builds from the film's poster when there is one.
- Test: "resting on now, the words fade and the film takes the stage".

## About: each year has its own composition (no stage headings)
- `LAYOUTS` in `components/explore/Journey.tsx` (wide / narrow ≤1024px) sets, per year, where the dot year, the words and the photo cluster sit (% of the screen).
- The dot year glides between spots with the scroll (inline translate in `applyText`); the words' dots fly to the new spot (ChapterDots); 2–3 overlapped photos per year (`journeyPhotos` in `content/media.ts`, stand-ins) deal in once the year is built.
- Chapter headings are sr-only on the stage; the stacked (phone) layout keeps them and shows the photos under each chapter.
- "now" has no photos; it still hands off to the film.

## About: links instead of photos, the year dissolves between spots, a pause before the film
- Photos removed again. Years carry real links (framed pills, `links` in `CHAPTERS`, Journey.tsx): 2022 → YouTube (Jeffrey_Creates); 2023–24 → Modrinth mods + GitHub (`contact.modrinth` added in content/portfolio.ts). The pills are marked `data-dot-frame` so the dot sampler (components/shared/dotText.ts) carries their frames at any size.
- yearField.ts: between years every particle comes apart into the loose cloud and re-forms as the next year; the box moves while it's dissolved.
- The film only takes over once "now" is fully formed (`atNow`), then after `FILM_MS` = 2400 ms.

## Year dots travel the whole stage; VR link in About

- The dot year canvas now covers the full stage. `YearField` takes a `boxes(W,H)` option: one box per year (from the layout's year spot) where that year's dots form. Between years the dots blow into a wide cloud and travel across the page to the next spot, instead of moving inside a small translated box.
- About 2022 links: YouTube · Jeffrey_Creates and VR videos · JeffreyVR6399.
- About 2023–24: only Minecraft mods (GitHub removed there; it stays in the contact list, where people look for code).
- Contact list: GitHub, LinkedIn, email (YouTube icon removed; the channels live in About).

## About placement with a reason; the film is scrolled into, not timed

- Each year is one centred column (year over its words). The columns walk left → right like a timeline (2018 at 24%, 2022 at 50%, 2023–24 at 76%); "now" returns to the middle, the present, where the film plays. `LAYOUTS` x is the column centre.
- The pinned stage has one more step (`STEPS = LAST + 1`, section height 100dvh + 5×80dvh). Scrolling past "now" sets `--film` 0..1: the words fade, the year dots blow apart and settle into the film's frame as a dotted screen with a red play mark (`YearField` `screen` option, measured from `.x-j-film`), then the film fades in over it. `is-film` (and the film not being inert) only from `--film` > 0.97. The old timer (`FILM_MS`) is gone.

## About as a mini timeline, then "now" zooms into the film

- The About stage is a mini timeline: 2018 forms in the far-left column, then 2022 bursts out of it into the next column, then 2023→24, then "now". Earlier years stay on screen with smaller dots (they read lighter). Only the newest year's words show, under its column (`LAYOUTS` in `Journey.tsx`, columns at 14/38/62/86%).
- One more step: the rest of the timeline dissolves and "now" zooms up to the centre. Its own dots slide to the matching spots of the big "now"; the other particles fill in the rest. The step after that turns it into the film's screen, as before.
- `yearField.ts` has a timeline mode (the `zoom` option plus `boxes`): `buildTimeline` gives each year its own particle group, and `tsc` sets how far each particle blows apart per step (0 for dots that stay put).
- Steps: `STEPS = LAST + 2`. The CSS vars are `--zoom` (fades the words) and `--film`. The stage height is `100dvh + 6 * 80dvh`.
- The words stay too. Earlier chapters remain under their years at `PAST` opacity (0.38, in `chapterDots.ts`), and their links stay clickable. The next chapter's dots fly out of the current words, which dim as they go. All the words fade together on the zoom.

## "now" is the film (small), then it grows
- Under "now" there are no words on the stage (they stay for screen readers): the film sits there small, 22vw wide, and can be played right away.
- One more scroll step (`STEPS = LAST + 1`, stage height `100dvh + 5*80dvh`): every dot pours into the film's small spot (`sink` in `yearField.ts`, aimed at its inner side so the growing film keeps covering it), the canvas fades, and the film grows to fill the stage (`--grow`, CSS-interpolated left/top/width in `explore.css`). The caption fades in near the end.
- The middle year now reads "2024" (was 2023–24).
- Each year's ribbon has its own frame (`RING_SHAPES` in `yearField.ts`, a superellipse per year): 2018 tilted oval, 2022 rounded box, 2024 oval leaning the other way, "now" a squircle.
- Past "now", the earlier words don't just fade: each column slides right into the growing film and shrinks as it goes, the nearest year first (`--out`/`--d`/`--nx` on `.x-chapter` in `explore.css`).
- The ribbons are alive: each surplus dot remembers its ring, angle and strand (`rings`/`rid`/`rth`/`roff`, `ringAt` in `yearField.ts`), and while a ribbon shows the loop keeps drawing it spinning its own way (`spin`, sign = direction: 2018 →, 2022 ←, 2024 → faster, now ←) with a slow slime wobble (`blob`). The loop only runs while the stage is visible and before the film.

- About rings: the motion is a calm drift now (small spin and blob values in `RING_SHAPES`), not slime. It eases in from rest over 2.5s once the build finishes (`since`/`amp` in yearField.ts), so the first ring doesn't snap from still to moving.
- Film → portrait LatticeMorph was tried and reverted (owner: worse). Instead the **mode switch** (ModeSweep.tsx) now uses the Work-hero halftone style: the screen becomes one fixed dot grid (pitch 4–5 px), the new page is sampled onto the same grid, and a front sweeps from the new tab's side resizing each dot old → new with curl drift, a push and a red/cyan fringe (PAN_MS 950).
- Mode switch lattice reverted (owner: worse); ModeSweep back to the side-by-side dot pan.
- Every DotMorph with a DOM target now has a **build** step (dotText.ts buildGrid): the flight is squeezed to land by p≈0.68, then a grey halftone grid of the target (fixed pitch ≥3.5px, rgb 150) grows in on a front from the source's centre with curl drift + red/cyan fringe (p 0.5–0.88), then the DOM fades in over it. Mode switch keeps the original pan.
- Grey build step reverted (owner: felt wrong). Plain DotMorph dots everywhere; the grey halftone build stays only in the Work hero (HalftoneMorph).
