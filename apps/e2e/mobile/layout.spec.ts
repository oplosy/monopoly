import { expect, test, type Page } from '@playwright/test';

/** Where everything is on the crowded table, measured in one go. */
function measure(page: Page) {
  return page.evaluate(() => {
    const box = (el: Element) => {
      const { left, top, right, bottom, width, height } = el.getBoundingClientRect();
      return { left, top, right, bottom, width, height };
    };
    const all = (selector: string) => [...document.querySelectorAll(selector)].map(box);
    const handCards = [...document.querySelectorAll('.hand-card')];
    return {
      hand: handCards.map(box),
      tappable: handCards.map((el) => {
        const r = el.getBoundingClientRect();
        return document.elementFromPoint(r.left + 22, r.top + r.height / 2)?.closest('.hand-card') === el;
      }),
      mine: all('.mine .tile'),
      theirs: all('.tiles .tile'),
      controls: all('button:not(.hand-card):not(.tile)'),
      parts: ['.menu', '.opponent', '.narrator', '.side'].flatMap(all),
    };
  });
}

type Box = { left: number; top: number; right: number; bottom: number };
const overlap = (a: Box, b: Box) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;

async function openCrowded(page: Page, width: number, height: number, safe: Record<string, number> = {}) {
  await page.setViewportSize({ width, height });
  await page.goto('/?scene=crowded');
  await expect(page.locator('.hand-card')).toHaveCount(12);
  await page.evaluate((insets) => {
    for (const [side, px] of Object.entries(insets)) document.documentElement.style.setProperty(`--safe-${side}`, `${px}px`);
  }, safe);
  await page.evaluate(() => document.fonts.ready.then(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))));
}

async function expectFits(page: Page, width: number, height: number, safe: Record<string, number> = {}) {
  const t = await measure(page);
  expect(t.tappable, 'every hand card has a strip under the thumb').toEqual(Array(12).fill(true));
  const { left = 0, right = 0, bottom = 0 } = safe;
  const everything = [...t.hand, ...t.mine, ...t.theirs, ...t.controls, ...t.parts];
  // Half a pixel of rounding is not a card under the notch.
  for (const b of everything) {
    expect(b.left).toBeGreaterThanOrEqual(left - 0.5);
    expect(b.top).toBeGreaterThanOrEqual(0);
    expect(b.right).toBeLessThanOrEqual(width - right + 0.5);
    expect(b.bottom).toBeLessThanOrEqual(height - bottom + 0.5);
  }
  const groups = [t.hand, t.mine, ...t.parts.map((p) => [p])];
  groups.forEach((a, i) =>
    groups.slice(i + 1).forEach((b) => {
      expect(a.some((x) => b.some((y) => overlap(x, y))), 'parts of the table overlap').toBe(false);
    }),
  );
  for (const c of t.controls) {
    expect(c.width).toBeGreaterThanOrEqual(44);
    expect(c.height).toBeGreaterThanOrEqual(44);
  }
  return t;
}

for (const [width, height, hand, mine, theirs] of [[844, 390, 96, 64, 44], [740, 360, 84, 56, 40]] as const) {
  test(`cards are large enough at ${width}×${height}`, async ({ page }) => {
    await openCrowded(page, width, height);
    const t = await expectFits(page, width, height);
    expect(t.mine).toHaveLength(7);
    expect(t.theirs).toHaveLength(12);
    for (const b of t.hand) expect(b.width).toBeGreaterThanOrEqual(hand);
    for (const b of t.mine) expect(b.width).toBeGreaterThanOrEqual(mine);
    for (const b of t.theirs) expect(b.width).toBeGreaterThanOrEqual(theirs);
  });
}

test('nothing sits under a notch or the gesture bar', async ({ page }) => {
  const iphone = { left: 47, right: 47, bottom: 21 };
  await openCrowded(page, 844, 390, iphone);
  await expectFits(page, 844, 390, iphone);
  await openCrowded(page, 740, 360, { left: 30 });
  await expectFits(page, 740, 360, { left: 30 });
});

test('the table shrinks when the address bar takes height', async ({ page }) => {
  await openCrowded(page, 740, 300);
  await expectFits(page, 740, 300);
});

test('a phone held upright is asked to turn', async ({ page }) => {
  await openCrowded(page, 390, 844);
  await expect(page.getByText('Turn your phone sideways')).toBeVisible();
  await expect(page.locator('.phone-table')).toBeHidden();
});

test('the app asks no other host for anything', async ({ page }) => {
  const hosts = new Set<string>();
  page.on('request', (r) => r.url().startsWith('data:') || hosts.add(new URL(r.url()).host));
  await openCrowded(page, 844, 390);
  expect([...hosts]).toEqual(['127.0.0.1:3200']);
});

test('the rent form keeps its Charge button on a short screen', async ({ page }) => {
  await page.setViewportSize({ width: 740, height: 300 });
  await page.goto('/?scene=crowded');
  await page.locator('[data-card="rent-any-1"]').tap({ position: { x: 20, y: 30 } });
  await page.waitForTimeout(350);
  await page.locator('.choice.primary').tap();
  const charge = page.getByRole('button', { name: /^Charge/ });
  const box = (await charge.boundingBox())!;
  expect(box.y + box.height).toBeLessThanOrEqual(300);
  await charge.click({ trial: true });
});

test('cards in the air stay out of an open sheet', async ({ page }) => {
  await page.goto('/?scene=start');
  await page.locator('[data-card="act-passGo-1"]').tap({ position: { x: 20, y: 40 } });
  await page.waitForTimeout(350);
  await page.locator('.choice.primary').tap();
  await expect(page.locator('.flight').first()).toBeVisible();
  await page.locator('[data-card="money-1-1"]').tap({ position: { x: 20, y: 40 } });
  await expect(page.getByRole('dialog')).toBeVisible();
  expect(await page.locator('.flight-layer').evaluate((el) => getComputedStyle(el).visibility)).toBe('hidden');
});

test('a short screen with a notch keeps clear of the gesture bar', async ({ page }) => {
  const safe = { left: 47, right: 47, bottom: 21 };
  await openCrowded(page, 844, 340, safe);
  await expectFits(page, 844, 340, safe);
});

test('two fingers on the table do not zoom the page', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'draws its touches with a Chrome command');
  await openCrowded(page, 844, 390);
  const cdp = await page.context().newCDPSession(page);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', gap: number) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: 600 - gap, y: 180, id: 1 }, { x: 600 + gap, y: 180, id: 2 }] });
  await touch('touchStart', 20);
  for (let gap = 30; gap <= 110; gap += 10) await touch('touchMove', gap);
  await touch('touchEnd', 0);
  expect(await page.evaluate(() => visualViewport!.scale)).toBe(1);
});
