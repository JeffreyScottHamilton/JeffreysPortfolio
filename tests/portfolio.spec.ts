import { expect, test, type Page } from "@playwright/test";
import { certificates, projects } from "../content/portfolio";
import { lifeVideo } from "../content/media";

/** once the life video is in, it replaces the "coming soon" frame */
const film = lifeVideo.status === "ready";

/** Skip the intro unless a test wants it; optionally start in a mode. */
async function boot(page: Page, mode: "work" | "explore" = "work", intro = false) {
  await page.addInitScript(
    ([m, i]) => {
      if (!i) sessionStorage.setItem("jh-intro-seen", "1");
      if (!sessionStorage.getItem("jh-mode"))
        sessionStorage.setItem("jh-mode", m as string);
    },
    [mode, intro] as const,
  );
}
const errors = (page: Page) => {
  const list: string[] = [];
  page.on("pageerror", (e) => list.push(e.message));
  page.on("console", (m) => m.type() === "error" && list.push(m.text()));
  return list;
};

test("header: Work/Explore toggle, no dropdown", async ({ page }) => {
  await boot(page);
  const errs = errors(page);
  await page.goto("/");
  const header = page.locator(".site-header");
  await expect(header.getByRole("button", { name: "Work" })).toHaveAttribute("aria-pressed", "true");
  await expect(header.getByRole("button", { name: "About" })).toHaveAttribute("aria-pressed", "false");
  await expect(header.locator("select, [aria-haspopup], [aria-expanded]")).toHaveCount(0);
  expect(errs).toEqual([]);
});

test("Work: hero copy, eleven projects in order, nine certificates, contact links", async ({ page }) => {
  await boot(page);
  const errs = errors(page);
  await page.goto("/");
  await expect(page.locator("#hero-title")).toHaveAccessibleName(/Jeffrey\s*Hamilton/);
  await expect(page.getByText("I turn ideas into")).toBeVisible();
  const main = page.locator("main");
  const text = (await main.innerText()).replace(/\s+/g, " ");
  let at = 0;
  for (const p of projects) {
    const i = text.indexOf(p.name, at);
    expect(i, `${p.name} after previous project`).toBeGreaterThan(-1);
    at = i;
  }
  for (const c of certificates) {
    const link = page.getByRole("link", { name: `${c.title} certificate, ${c.date}` });
    await expect(link).toHaveCount(1);
    await expect(link).toHaveAttribute("href", c.href);
  }
  await expect(page.locator('#contact .contact-list a[href^="https://github.com/"]')).toHaveCount(1);
  await expect(page.locator('#contact .contact-list a[href^="mailto:"]')).toHaveCount(1);
  await expect(page.locator('#contact .contact-list a[href*="linkedin.com"]')).toHaveCount(1);
  await expect(page.locator('#contact .contact-list a[href*="youtube.com"]')).toHaveCount(0);
  await expect(page.locator('main a[href="#"]')).toHaveCount(0);
  expect(errs).toEqual([]);
});

test("certificate name shows on keyboard focus", async ({ page }) => {
  await boot(page);
  await page.goto("/");
  const first = page.getByRole("link", { name: new RegExp(`^${certificates[5].title} certificate`) });
  await first.focus();
  await expect(page.getByText(certificates[5].title, { exact: false }).first()).toBeVisible();
});

test("mode switch: dissolve swaps content, persists, and restarts at the top", async ({ page }) => {
  await boot(page);
  await page.goto("/");
  await page.locator("#contact").scrollIntoViewIfNeeded();
  await page.getByRole("button", { name: "About" }).click();
  await expect(page.locator("#hero-title")).toHaveAccessibleName(/person behind the projects/i);
  await expect(page.getByRole("button", { name: "About" })).toHaveAttribute("aria-pressed", "true");
  await page.waitForTimeout(1300);
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await expect(page.locator("#top").getByText("A little of how I got here.")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: "About" })).toHaveAttribute("aria-pressed", "true");
});

test("Explore: \"now\" rests, then scrolling on turns its dots into the film", async ({ page }) => {
  await boot(page, "explore");
  const errs = errors(page);
  await page.goto("/");
  await expect(page.locator("#top").getByText("A little of how I got here.")).toBeVisible();
  const journey = page.locator("#journey");
  await expect(journey).toHaveClass(/is-stage/);
  // stage steps: 2018, 2022, 2024, now, film (the last is the section's end)
  const to = (where: "now" | "first" | "film") =>
    page.evaluate((w) => {
      const j = document.getElementById("journey")!;
      const top = j.getBoundingClientRect().top + scrollY;
      const R = j.offsetHeight - innerHeight;
      scrollTo(0, w === "first" ? top : w === "now" ? top + (R * 3) / 4 : top + R);
    }, where);
  // the first year: words showing, film tucked away (and not focusable)
  await page.waitForTimeout(800);
  await to("first");
  await page.waitForTimeout(1500);
  await expect(journey).not.toHaveClass(/is-film/);
  await expect(page.locator(".x-j-film")).toHaveAttribute("inert", "");
  // no photos and no stage headings (sr-only ones stay); years carry real links
  await expect(page.locator("#journey img")).toHaveCount(0);
  await expect(page.locator("#journey .x-chapter-title")).toHaveCount(0);
  await expect(page.locator('#ch-2022 a[href*="youtube.com"]')).toHaveCount(2);
  await expect(page.locator('#ch-2022 a[href*="@JeffreyVR6399"]')).toHaveCount(1);
  await expect(page.locator('#journey a[href*="github.com"]')).toHaveCount(0);
  await expect(page.locator('#ch-2024 a[href*="modrinth.com"]')).toHaveCount(1);
  // resting on "now": the film shows small under it, in place of the words, and can be played
  await to("now");
  await expect(journey).toHaveClass(/is-film/, { timeout: 6000 });
  await expect(page.locator(".x-j-film")).not.toHaveAttribute("inert", "");
  const filmW = () => page.locator(".x-j-film > *").evaluate((e) => e.getBoundingClientRect().width / innerWidth);
  await expect.poll(filmW).toBeLessThan(0.4);
  // one more scroll: the dots pour into it and it grows to fill the stage
  await to("film");
  await expect.poll(filmW).toBeGreaterThan(0.6);
  await expect(journey).toHaveClass(/is-film/);
  await expect(page.locator(".x-j-film")).not.toHaveAttribute("inert", "");
  await expect
    .poll(() => page.locator(".x-j-chapters").evaluate((e) => +getComputedStyle(e).opacity))
    .toBe(0);
  await expect(page.locator(".x-j-film")).toBeVisible();
  // back up: the words return
  await to("first");
  await expect(journey).not.toHaveClass(/is-film/, { timeout: 5000 });
  expect(errs).toEqual([]);
});

test("Explore: the life video loads nothing until play, then streams and plays", async ({ page }) => {
  test.skip(!film, "the life video isn't in yet (a placeholder shows)");
  await boot(page, "explore");
  const errs = errors(page);
  const media: string[] = [];
  page.on("request", (r) => {
    if (/\/media\/life\/(?!poster)|hls/.test(r.url())) media.push(r.url());
  });
  await page.goto("/");
  const box = page.locator("[data-life-video]");
  await expect(box).toHaveCount(1);
  // the film takes the stage at the end of the pinned scroll (desktop)
  await page.evaluate(() => {
    const r = document.getElementById("journey")!.getBoundingClientRect();
    scrollTo(0, r.bottom - innerHeight + scrollY);
  });
  await expect(page.locator("#journey")).toHaveClass(/is-film/, { timeout: 5000 });
  await page.waitForTimeout(1200);
  expect(media, "no stream or player code before play").toEqual([]);
  await box.getByRole("button", { name: /^Play/ }).click();
  const video = box.locator("video");
  await expect(video).toHaveCount(1);
  await expect
    .poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime), { timeout: 15_000 })
    .toBeGreaterThan(0.5);
  // scrolled away, it pauses
  await page.evaluate(() => scrollTo(0, 0));
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
  expect(errs).toEqual([]);
});

for (const width of [390, 768, 1440]) {
  test(`no horizontal overflow at ${width}px in both modes`, async ({ page }) => {
    for (const mode of ["work", "explore"] as const) {
      await page.setViewportSize({ width, height: 900 });
      await boot(page, mode);
      await page.goto("/");
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      );
      expect(overflow, `${mode} @${width}`).toBeLessThanOrEqual(0);
    }
  });
}

test("intro plays once with an immediate skip; reduced motion shows the finished hero", async ({ browser }) => {
  const page = await browser.newPage();
  await page.goto("/");
  const skip = page.getByRole("button", { name: "Skip intro" });
  await expect(skip).toBeVisible();
  await skip.click();
  await expect(skip).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("button", { name: "Skip intro" })).toHaveCount(0);
  await page.close();
  const reduced = await browser.newPage({ reducedMotion: "reduce" });
  await reduced.goto("/");
  await expect(reduced.getByRole("button", { name: "Skip intro" })).toHaveCount(0);
  await expect(reduced.locator("#hero-title")).toBeVisible();
  await reduced.close();
});

test("content survives without canvas", async ({ page }) => {
  await boot(page);
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto("/");
  await expect(page.locator("#hero-title")).toBeVisible();
  await expect(page.getByText(projects[10].name).first()).toBeAttached();
});

for (const mode of ["work", "explore"] as const) {
  test(`${mode}: reaching the end loops seamlessly to the top`, async ({ page }) => {
    await boot(page, mode);
    const errs = errors(page);
    await page.goto("/");
    await expect(page.locator("main [data-loop-end]")).toHaveCount(1);
    // scroll like a person (wheel), past the end; the page must wrap to the top
    let wrapped = false,
      deepest = 0;
    for (let i = 0; i < 80 && !wrapped; i++) {
      await page.mouse.wheel(0, 600);
      await page.waitForTimeout(60);
      const y = await page.evaluate(() => scrollY);
      if (deepest > 1500 && y < 5) wrapped = true;
      deepest = Math.max(deepest, y);
    }
    expect(wrapped, `wrapped after reaching ${deepest}px`).toBe(true);
    // scrolling back up from the top is just the top; scrolling down works again
    await page.mouse.wheel(0, 800);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(100);
    expect(errs).toEqual([]);
  });
}

test("certificate: click opens it, press-and-drag does not", async ({ page, context }) => {
  await boot(page);
  await page.route("**/*.pdf", (r) => r.fulfill({ status: 200, body: "pdf" }));
  await page.goto("/");
  // the icons fly in with the intro: wait until the button has settled
  const btn = page.locator(".wk-cert-btn").nth(5);
  let box = (await btn.boundingBox())!;
  await expect
    .poll(async () => {
      const prev = box;
      await page.waitForTimeout(150);
      box = (await btn.boundingBox())!;
      return Math.hypot(box.x - prev.x, box.y - prev.y);
    })
    .toBeLessThan(0.5);
  const cx = box.x + box.width / 2,
    cy = box.y + box.height / 2;
  const opened = context.waitForEvent("page", { timeout: 4000 });
  await page.mouse.move(cx, cy);
  await page.mouse.down();
  await page.mouse.up();
  await opened;
  let dragOpened = false;
  context.once("page", () => (dragOpened = true));
  await page.mouse.move(cx, cy);
  await page.mouse.down();
  await page.mouse.move(cx + 150, cy + 120, { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(1200);
  expect(dragOpened).toBe(false);
});

for (const [width, height] of [
  [390, 664],
  [360, 780],
] as const) {
  test(`phone ${width}×${height}: own composition, no overflow, portrait up top, contact links in place`, async ({ browser }) => {
    for (const mode of ["work", "explore"] as const) {
      const ctx = await browser.newContext({
        viewport: { width, height },
        deviceScaleFactor: 3,
        isMobile: true,
        hasTouch: true,
      });
      const page = await ctx.newPage();
      await boot(page, mode);
      const errs = errors(page);
      await page.goto("/");
      await page.waitForTimeout(600);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      expect(overflow, `${mode} @${width}: horizontal overflow`).toBeLessThanOrEqual(0);
      // first screen: the hero portrait sits in the upper part of the viewport
      const portrait = page.locator("#top .portrait").first();
      const box = (await portrait.boundingBox())!;
      expect(box.y, `${mode}: portrait top`).toBeLessThan(height * 0.6);
      expect(box.y + box.height, `${mode}: portrait visible on the first screen`).toBeLessThanOrEqual(height);
      // the title overlaps the lower part of the portrait, on the first screen
      const title = (await page.locator("#hero-title").boundingBox())!;
      expect(title.y + title.height).toBeLessThanOrEqual(height);
      expect(title.y).toBeGreaterThan(box.y);
      if (mode === "work") {
        // contact rows: ≥ 44px targets, inside #contact
        await page.locator("#contact").scrollIntoViewIfNeeded();
        const c = (await page.locator("#contact").boundingBox())!;
        const links = page.locator("#contact .contact-list a");
        await expect(links).toHaveCount(3);
        for (let i = 0; i < 3; i++) {
          const l = links.nth(i);
          await expect(l).toBeVisible();
          const b = (await l.boundingBox())!;
          expect(b.width).toBeGreaterThanOrEqual(44);
          expect(b.height).toBeGreaterThanOrEqual(44);
          expect(b.x).toBeGreaterThanOrEqual(c.x);
          expect(b.x + b.width).toBeLessThanOrEqual(c.x + c.width);
          expect(b.y).toBeGreaterThanOrEqual(c.y);
          expect(b.y + b.height).toBeLessThanOrEqual(c.y + c.height);
        }
        // certificates: one row of beads
        const ys = await page
          .locator("#top .wk-cert")
          .evaluateAll((els) => els.map((e) => e.getBoundingClientRect().top));
        expect(ys.length).toBeGreaterThan(8);
        expect(Math.max(...ys) - Math.min(...ys), "certificates in one row").toBeLessThan(2);
      } else {
        // contact copy is fully formed at rest once it has been reached
        const title = page.locator("#contact .x-c-title");
        await title.scrollIntoViewIfNeeded();
        await expect
          .poll(() => title.evaluate((e) => getComputedStyle(e).getPropertyValue("--dt").trim()))
          .toBe("");
        await expect(page.locator("#contact .contact-email a")).toBeVisible();
      }
      expect(errs).toEqual([]);
      await ctx.close();
    }
  });
}
