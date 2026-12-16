import { test, expect, type Page } from '@playwright/test';

/**
 * TODO #66: GSAP ScrollTrigger parallax on the hero's three decorative layers (dot grid 100 px, soft ring 160 px, laptop illustration 60 px). Real-browser checks: the layers actually move while the hero is
 * visible under the sticky header, never leave a blank edge or overflow, the foreground is untouched, and it is off on phones, short viewports and with reduced motion.
 */

async function open(page: Page, width: number, height: number): Promise<void> {
  await page.setViewportSize({ width, height });
  await page.goto('/quiz');
  await page.locator('.qd-hero').waitFor({ state: 'visible', timeout: 30_000 });
  await page.waitForTimeout(2500); // entrance animations + the lazy GSAP / ScrollTrigger chunks
}

const shifts = (page: Page) =>
  page.evaluate(() => {
    const y = (sel: string): number => {
      const t = getComputedStyle(document.querySelector(sel)!).transform;
      return t === 'none' ? 0 : new DOMMatrix(t).m42;
    };
    return { dots: y('.qd-hero__dots'), ring: y('.qd-hero__ring'), laptop: y('.qd-hero__art .qd-laptop') };
  });

const scrollTo = async (page: Page, y: number): Promise<void> => {
  await page.evaluate((to) => window.scrollTo(0, to), y);
  await page.waitForTimeout(350);
};

for (const [name, width, height] of [
  ['desktop', 1350, 900],
  ['tablet', 820, 1000]
] as const) {
  test.describe(`hero parallax, ${name}`, () => {
    test('the dot grid and the ring really move while the hero is still visible below the sticky header, up to 100 px, 160 px and 60 px', async ({ page }) => {
      await open(page, width, height);
      expect(await shifts(page)).toEqual({ dots: 0, ring: 0, laptop: 0 }); // the initial appearance
      await scrollTo(page, 150);
      const mid = await shifts(page);
      expect(mid.dots).toBeGreaterThan(20); // clearly visible long before the hero has left
      expect(mid.ring).toBeGreaterThan(30);
      expect(mid.laptop).toBeGreaterThan(8);
      const heroBottom = await page.evaluate(() => document.querySelector('.qd-hero')!.getBoundingClientRect().bottom);
      expect(heroBottom).toBeGreaterThan(75); // the hero is still on screen below the 75 px header
      await scrollTo(page, 1200);
      const end = await shifts(page);
      expect(end.dots).toBeCloseTo(100, 0);
      expect(end.ring).toBeCloseTo(160, 0);
      expect(end.laptop).toBeCloseTo(60, 0);
      await scrollTo(page, 0);
      expect(await shifts(page)).toEqual({ dots: 0, ring: 0, laptop: 0 }); // and back
    });

    test('no blank edge, no overflow, no layout shift, the foreground and the sticky header untouched', async ({ page }) => {
      await open(page, width, height);
      const before = await page.evaluate(() => ({ docH: document.documentElement.scrollHeight, heroH: document.querySelector('.qd-hero')!.getBoundingClientRect().height }));
      await scrollTo(page, 1200);
      const m = await page.evaluate(() => {
        const hero = document.querySelector('.qd-hero')!.getBoundingClientRect();
        const dots = document.querySelector('.qd-hero__dots')!.getBoundingClientRect();
        const ring = document.querySelector('.qd-hero__ring')!.getBoundingClientRect();
        const tf = (sel: string): string => getComputedStyle(document.querySelector(sel)!).transform;
        const lap = document.querySelector('.qd-hero__art .qd-laptop')!.getBoundingClientRect();
        const copyR = document.querySelector('.qd-hero__copy')!.getBoundingClientRect();
        const statsR = document.querySelector('.quiz-stats')!.getBoundingClientRect();
        const hit = (a: DOMRect, b: DOMRect): boolean => !(a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom);
        const art = getComputedStyle(document.querySelector('.qd-hero__art')!);
        return {
          laptopInsideHero: lap.top >= hero.top && lap.bottom <= hero.bottom && lap.left >= hero.left && lap.right <= hero.right, // never clipped
          laptopOverlapsCopy: hit(lap, copyR),
          laptopOverlapsStats: hit(lap, statsR),
          artAnimation: art.animationName, // the CSS entrance animation still belongs to the WRAPPER...
          artTransform: art.transform, // ...whose own transform stays the animation's identity: the parallax is on the laptop inside it
          artWrapperTargeted: document.querySelector('.qd-hero__art')!.getAttribute('style') ?? '',
          dotsCoverTop: dots.top <= hero.top, // the dot layer still starts above the hero's top edge: no blank strip
          dotsCoverBottom: dots.bottom >= hero.bottom,
          ringOverlaps: ring.bottom > hero.top && ring.top < hero.bottom,
          overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth,
          docH: document.documentElement.scrollHeight,
          heroH: hero.height,
          copy: tf('.qd-hero__copy'),
          stats: tf('.quiz-stats'),
          title: tf('.qd-hero__title'),
          headerTop: document.querySelector('.qd-header')!.getBoundingClientRect().top,
          bgAria: document.querySelector('.qd-hero__bg')!.getAttribute('aria-hidden')
        };
      });
      expect(m.dotsCoverTop).toBe(true);
      expect(m.dotsCoverBottom).toBe(true);
      expect(m.ringOverlaps).toBe(true);
      expect(m.overflowX).toBe(false);
      expect(m.docH).toBe(before.docH);
      expect(m.heroH).toBe(before.heroH);
      expect(m.copy).toBe('none');
      expect(m.stats).toBe('none');
      expect(m.title).toBe('none');
      expect(m.headerTop).toBe(0);
      expect(m.bgAria).toBe('true');
      expect(m.laptopInsideHero).toBe(true);
      expect(m.laptopOverlapsCopy).toBe(false);
      expect(m.laptopOverlapsStats).toBe(false);
      expect(m.artAnimation).toBe('qd-hero-art-in');
      expect(['none', 'matrix(1, 0, 0, 1, 0, 0)']).toContain(m.artTransform);
      expect(m.artWrapperTargeted).not.toContain('transform');
    });

    test('the hero statistics still count up to their final values', async ({ page }) => {
      await open(page, width, height);
      await page.waitForTimeout(1500);
      const nums = await page.locator('.quiz-stats .stat-num').allTextContents();
      expect(nums.length).toBeGreaterThanOrEqual(5);
      for (const n of nums) expect(Number(n.trim())).toBeGreaterThan(0);
    });

    test('dark mode: the layers move the same way', async ({ page }) => {
      await open(page, width, height);
      await page.locator('.selection-theme-toggle button').click();
      await page.waitForTimeout(500);
      await scrollTo(page, 1200);
      const end = await shifts(page);
      expect(end.dots).toBeCloseTo(100, 0);
      expect(end.ring).toBeCloseTo(160, 0);
      expect(end.laptop).toBeCloseTo(60, 0);
    });

    test('route navigation: leaving and coming back leaves nothing behind and the effect works again', async ({ page }) => {
      await open(page, width, height);
      await scrollTo(page, 300);
      await page.goto('/interview');
      await page.waitForTimeout(800);
      await open(page, width, height);
      expect(await shifts(page)).toEqual({ dots: 0, ring: 0, laptop: 0 });
      await scrollTo(page, 1200);
      expect((await shifts(page)).ring).toBeCloseTo(160, 0);
    });
  });
}

test('phone width (760 px or less): no parallax', async ({ page }) => {
  await open(page, 375, 800);
  await scrollTo(page, 1200);
  expect(await shifts(page)).toEqual({ dots: 0, ring: 0, laptop: 0 });
});

test('short viewport (520 px high or less): no parallax', async ({ page }) => {
  await open(page, 1000, 480);
  await scrollTo(page, 1200);
  expect(await shifts(page)).toEqual({ dots: 0, ring: 0, laptop: 0 });
});

test('prefers-reduced-motion: no parallax, even after switching it on while the page is open', async ({ page }) => {
  await open(page, 1350, 900);
  await scrollTo(page, 1200);
  expect((await shifts(page)).ring).toBeCloseTo(160, 0);
  await page.emulateMedia({ reducedMotion: 'reduce' }); // a live preference change
  await page.waitForTimeout(400);
  await scrollTo(page, 1200);
  expect(await shifts(page)).toEqual({ dots: 0, ring: 0, laptop: 0 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.waitForTimeout(1200);
  await scrollTo(page, 300);
  expect((await shifts(page)).ring).toBeGreaterThan(40); // and it starts again
});

test('resizing from desktop to a phone width switches it off, and back on', async ({ page }) => {
  await open(page, 1350, 900);
  await scrollTo(page, 1200);
  expect((await shifts(page)).dots).toBeCloseTo(100, 0);
  await page.setViewportSize({ width: 600, height: 900 });
  await page.waitForTimeout(500);
  expect(await shifts(page)).toEqual({ dots: 0, ring: 0, laptop: 0 });
  await page.setViewportSize({ width: 1350, height: 900 });
  await page.waitForTimeout(1500);
  await scrollTo(page, 1200);
  expect((await shifts(page)).dots).toBeCloseTo(100, 0);
});

test('lazy loading: the ScrollTrigger chunk is requested on an eligible viewport and NOT on a phone or a short viewport', async ({ page }) => {
  const requested: string[] = [];
  page.on('request', (r) => {
    if (/ScrollTrigger/i.test(r.url())) requested.push(r.url());
  });
  await open(page, 375, 800);
  await scrollTo(page, 600);
  expect(requested).toEqual([]);
  await page.setViewportSize({ width: 1000, height: 480 });
  await page.waitForTimeout(800);
  expect(requested).toEqual([]);
  await page.setViewportSize({ width: 1350, height: 900 }); // becomes eligible: fetched now
  await page.waitForTimeout(2500);
  expect(requested.length).toBeGreaterThan(0);
  await scrollTo(page, 1200);
  expect((await shifts(page)).laptop).toBeCloseTo(60, 0);
});

test('failure fallback: if the ScrollTrigger chunk cannot be loaded the hero stays static and fully usable, with no page error', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route(/ScrollTrigger/i, (route) => route.abort());
  await open(page, 1350, 900);
  await scrollTo(page, 1200);
  expect(await shifts(page)).toEqual({ dots: 0, ring: 0, laptop: 0 });
  expect(await page.locator('.qd-hero__title').isVisible()).toBe(true);
  expect(errors).toEqual([]);
});
