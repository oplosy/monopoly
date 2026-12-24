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
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await page.setViewportSize({ width: 740, height: 360 });
    await page.goto('/?seed=18&fast=1');
    await page.getByRole('button', { name: bots === 1 ? '1 opponent' : '2 opponents' }).tap();
    const over = page.getByRole('button', { name: 'Play again' });
    const deadline = Date.now() + 150_000;
    while (!(await over.isVisible())) {
      expect(Date.now(), 'the game ends').toBeLessThan(deadline);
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
  });
}
