import { expect, test, type Page } from '@playwright/test';

/** Taps whatever the table offers next; false when it is a bot's move. */
async function playOn(page: Page): Promise<boolean> {
  const next = await page.evaluate(() => {
    const has = (selector: string) => document.querySelector(selector) !== null;
    if (has('.sheet')) {
      if (has('.sheet .choice.primary:enabled')) return '.sheet .choice.primary:enabled';
      if (has('.sheet .color')) return '.sheet .color';
      if (has('.shown-card > button')) return '.shown-card > button';
      return '.sheet .choice';
    }
    if (has('.is-target')) return '.is-target';
    const button = document.querySelector<HTMLButtonElement>('.end-turn')!;
    if (button.textContent!.startsWith('Discard')) return button.disabled ? '.hand-card[aria-pressed="false"]' : '.end-turn';
    if (button.disabled) return null;
    return has('.hand-card.tone-playable') ? '.hand-card.tone-playable' : '.end-turn';
  });
  if (!next) return false;
  // A hand card shows only its left strip under the next one.
  const position = next.startsWith('.hand-card') ? { x: 22, y: 40 } : undefined;
  await page.locator(next).first().tap({ position, timeout: 3000 }).catch((err: Error) => {
    // A bot may have changed the table between looking and tapping.
    if (!err.message.includes('Timeout')) throw err;
  });
  return true;
}

for (const bots of [1, 2]) {
  test(`a whole game against ${bots} on a small phone, by touch alone`, async ({ page }) => {
    test.setTimeout(170_000);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(`${m.text()} ${m.location().url}`));
    await page.setViewportSize({ width: 740, height: 360 });
    // One game with animations off; the other starts with the cards flying and switches them off to finish sooner.
    if (bots === 2) await page.addInitScript(() => localStorage.setItem('dealcity.motion', 'off'));
    await page.goto('/?seed=18&fast=1');
    await page.getByRole('button', { name: 'Play', exact: true }).tap();
    await page.getByRole('button', { name: String(bots), exact: true }).tap();
    await page.getByRole('button', { name: 'Start' }).tap();
    const over = page.getByRole('button', { name: 'Play again' });
    const deadline = Date.now() + 150_000;
    const hints = new Set<string>();
    let leaveAt = bots === 1 ? Date.now() + 8_000 : Infinity;
    let calmAt = bots === 1 ? Date.now() + 30_000 : Infinity;
    while (!(await over.isVisible())) {
      expect(Date.now(), 'the game ends').toBeLessThan(deadline);
      if (Date.now() > calmAt && !(await page.locator('.sheet, .aim').count())) {
        calmAt = Infinity;
        await page.locator('.menu').tap();
        await page.waitForTimeout(320);
        await page.getByRole('switch', { name: 'Animations' }).tap();
        await page.getByRole('button', { name: 'Keep playing' }).tap();
      }
      if (Date.now() > leaveAt && !(await page.locator('.sheet, .aim').count())) {
        leaveAt = Infinity;
        await page.locator('.menu').tap();
        await page.waitForTimeout(320);
        await page.getByRole('button', { name: 'Home' }).tap();
        await page.getByRole('button', { name: 'Continue' }).tap();
      }
      // One game reads its hints; the other plays past them.
      const hint = page.getByRole('note');
      if (bots === 1 && (await hint.isVisible())) {
        const text = (await hint.locator('p').textContent())!;
        expect(hints, 'a hint comes once').not.toContain(text);
        hints.add(text);
        // The sheet takes no taps in its first moment.
        await page.waitForTimeout(320);
        await hint.getByRole('button', { name: 'Got it' }).tap();
        await expect(hint.filter({ hasText: text })).toHaveCount(0);
        continue;
      }
      if (!(await playOn(page))) await page.waitForTimeout(60);
      const outside = await page.evaluate(() =>
        [...document.querySelectorAll('.top, .hand, .mine, .side, .sheet')]
          .filter((el) => {
            const r = el.getBoundingClientRect();
            return r.left < -0.5 || r.top < -0.5 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5;
          })
          .map((el) => el.className),
      );
      expect(outside).toEqual([]);
    }
    expect(errors).toEqual([]);
    if (bots === 1) {
      expect(leaveAt, 'left for Home once').toBe(Infinity);
      expect(hints.size, [...hints].join('\n')).toBe(4);
    }
  });
}

test('a card dragged with a finger lands in the bank', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'draws its touches with a Chrome command');
  await page.goto('/?scene=start');
  const box = async (selector: string) => {
    const b = (await page.locator(selector).boundingBox())!;
    return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  };
  const from = await box('.hand-card[data-card="money-2-1"]');
  const to = await box('.bank');
  const cdp = await page.context().newCDPSession(page);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', at?: { x: number; y: number }) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: at ? [at] : [] });
  await touch('touchStart', from);
  for (let i = 1; i <= 10; i++) await touch('touchMove', { x: from.x + ((to.x - from.x) * i) / 10, y: from.y + ((to.y - from.y) * i) / 10 });
  await expect(page.locator('.side.is-over')).toBeVisible();
  await page.screenshot({ path: 'test-results/drag.png' });
  await touch('touchEnd');
  await expect(page.getByRole('button', { name: 'Your bank, 2M' })).toBeVisible();
  await expect(page.locator('.held-card')).toHaveCount(0);
  await expect(page.getByRole('dialog')).toHaveCount(0);
});
