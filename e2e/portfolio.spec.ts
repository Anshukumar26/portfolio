import { test, expect, type Page } from '@playwright/test';

const SCENES = ['hero', 'about', 'work', 'journey', 'skills', 'awards', 'contact'] as const;
const LABELS: Record<(typeof SCENES)[number], string> = {
  hero: 'Hello',
  about: 'About',
  work: 'Work',
  journey: 'Journey',
  skills: 'Toolkit',
  awards: 'Awards',
  contact: 'Contact',
};

async function boot(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`);
  });
  await page.goto('/');
  await page.waitForFunction(() => (window as unknown as { __introDone?: boolean }).__introDone === true, null, {
    timeout: 20_000,
  });
  await page.waitForTimeout(400);
  return errors;
}

async function scrollToScene(page: Page, id: string, p: number) {
  await page.evaluate(
    ([sceneId, progress]) => {
      const el = document.getElementById(`${sceneId}-wrap`)!;
      const y = el.offsetTop + (el.offsetHeight - window.innerHeight) * (progress as number);
      window.scrollTo(0, Math.round(y));
    },
    [id, p] as const,
  );
  await page.waitForTimeout(700);
}

/** Share of canvas pixels covered by the matted frame (alpha > 0.5). */
async function canvasCoverage(page: Page) {
  return page.evaluate(() => {
    const c = document.querySelector<HTMLCanvasElement>('.stage-canvas')!;
    const ctx = c.getContext('2d')!;
    const { data } = ctx.getImageData(0, 0, c.width, c.height);
    let opaque = 0;
    let total = 0;
    for (let i = 3; i < data.length; i += 4 * 7) {
      total++;
      if (data[i] > 127) opaque++;
    }
    return opaque / total;
  });
}

/** Visible text boxes (effective opacity > 0.3) that intersect the fixed HUD logo. */
async function logoCollisions(page: Page) {
  return page.evaluate(() => {
    const logo = document.querySelector('.hud-logo')!.getBoundingClientRect();
    const effectiveOpacity = (el: Element | null) => {
      let o = 1;
      for (let n = el; n && n instanceof HTMLElement; n = n.parentElement) {
        const cs = getComputedStyle(n);
        if (cs.display === 'none' || cs.visibility === 'hidden') return 0;
        o *= parseFloat(cs.opacity);
      }
      return o;
    };
    const hits: string[] = [];
    document
      .querySelectorAll('main .section-label, main h1, main h2, main h3, main .work-counter, main .contact-links a, main .about-manifesto, main .hero-greet')
      .forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) return;
        const overlap = r.left < logo.right && r.right > logo.left && r.top < logo.bottom && r.bottom > logo.top;
        if (overlap && effectiveOpacity(el) > 0.3) hits.push(`${el.className || el.tagName}: ${el.textContent?.slice(0, 30)}`);
      });
    return hits;
  });
}

test('loads cleanly and every frame asset is served', async ({ page, request }) => {
  const errors = await boot(page);
  const manifest = await (await request.get('/frames/manifest.json')).json();
  expect(manifest.count).toBe(240);
  expect(manifest.shots).toHaveLength(4);
  for (const dir of ['lg', 'sm']) {
    for (let i = 0; i < manifest.count; i++) {
      const res = await request.head(`/frames/${dir}/f${String(i).padStart(3, '0')}.webp`);
      expect(res.status(), `${dir}/f${i}`).toBe(200);
    }
  }
  expect(errors).toEqual([]);
});

test('person renders on the canvas in every scene and the HUD tracks it', async ({ page }, info) => {
  const errors = await boot(page);
  const mobile = (page.viewportSize()?.width ?? 0) < 820;
  for (const id of SCENES) {
    await scrollToScene(page, id, 0.5);
    const coverage = await canvasCoverage(page);
    expect(coverage, `canvas coverage in ${id}`).toBeGreaterThan(mobile ? 0.04 : 0.08);
    if (!mobile) {
      await expect(page.locator('.hud-nav button.active')).toHaveText(LABELS[id]);
    }
    await info.attach(`${id}.png`, { body: await page.screenshot(), contentType: 'image/png' });
  }
  expect(errors).toEqual([]);
});

test('person never disappears during scene-to-scene blade transitions', async ({ page }) => {
  await boot(page);
  await page.waitForTimeout(2500);
  const mobile = (page.viewportSize()?.width ?? 0) < 820;
  for (const id of SCENES.slice(1)) {
    const top = await page.evaluate((s) => document.getElementById(`${s}-wrap`)!.offsetTop, id);
    const vh = page.viewportSize()!.height;
    for (let f = -0.85; f <= 0; f += 0.1) {
      await page.evaluate((y) => window.scrollTo(0, y), Math.round(top + f * vh));
      await page.waitForTimeout(250);
      expect(await canvasCoverage(page), `${id} transition @ ${f.toFixed(2)}vh`).toBeGreaterThan(mobile ? 0.03 : 0.06);
    }
  }
});

test('no visible text collides with the fixed logo while scrolling', async ({ page }) => {
  await boot(page);
  for (const id of SCENES) {
    for (const p of [0.1, 0.5, 0.9]) {
      await scrollToScene(page, id, p);
      expect(await logoCollisions(page), `${id} @ ${p}`).toEqual([]);
    }
  }
});

test('work deck always shows a card while the deck is visible', async ({ page }) => {
  await boot(page);
  for (let k = 0; k <= 12; k++) {
    await scrollToScene(page, 'work', k / 12);
    const { deck, best } = await page.evaluate(() => {
      const deckEl = document.querySelector('.work-deck')!;
      const cards = [...document.querySelectorAll('.work-card')].map((c) => parseFloat(getComputedStyle(c).opacity));
      return { deck: parseFloat(getComputedStyle(deckEl).opacity), best: Math.max(...cards) };
    });
    // At the exact midpoint of a card swap the incoming card sits at 50% by design.
    if (deck > 0.3) expect(best, `step ${k}`).toBeGreaterThanOrEqual(0.45);
  }
});

test('nav pill scrolls to its section', async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) < 820, 'nav is hidden on mobile');
  await boot(page);
  await page.locator('.hud-nav button', { hasText: 'Work' }).click();
  await page.waitForTimeout(2500);
  await expect(page.locator('.hud-nav button.active')).toHaveText('Work');
  await page.locator('.hud-nav button', { hasText: 'Contact' }).click();
  await page.waitForTimeout(3000);
  await expect(page.locator('.hud-nav button.active')).toHaveText('Contact');
});

test('mobile layout: decorative work visuals hidden, contact links on screen', async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) >= 820, 'mobile only');
  await boot(page);
  await scrollToScene(page, 'work', 0.5);
  for (const v of await page.locator('.work-visual').all()) await expect(v).toBeHidden();
  await scrollToScene(page, 'contact', 1);
  const vw = page.viewportSize()!.width;
  const vh = page.viewportSize()!.height;
  for (const a of await page.locator('.contact-links a').all()) {
    const b = (await a.boundingBox())!;
    expect(b.x).toBeGreaterThanOrEqual(0);
    expect(b.x + b.width).toBeLessThanOrEqual(vw);
    expect(b.y + b.height).toBeLessThanOrEqual(vh);
  }
});
