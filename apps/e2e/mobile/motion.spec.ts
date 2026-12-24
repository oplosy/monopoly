import { expect, test, type Page } from '@playwright/test';

/** Runs `act` and returns the length of every frame until the flights it starts are over. */
async function framesDuring(page: Page, act: () => Promise<void>, name: string): Promise<number[]> {
  await page.evaluate(() => {
    const w = window as unknown as { frames: number[]; flown: number };
    w.frames = [];
    w.flown = 0;
    let last = 0;
    requestAnimationFrame(function tick(now) {
      const flying = document.querySelectorAll('.flight').length;
      w.flown = Math.max(w.flown, flying);
      if (flying > 0 && last > 0) w.frames.push(now - last);
      last = flying > 0 ? now : 0;
      requestAnimationFrame(tick);
    });
  });
  await act();
  await expect(page.locator('.flight').first()).toBeAttached();
  await expect(page.locator('.flight')).toHaveCount(0);
  const { frames, flown } = await page.evaluate(() => {
    const w = window as unknown as { frames: number[]; flown: number };
    return { frames: w.frames, flown: w.flown };
  });
  expect(flown, `${name}: cards in the air together`).toBeGreaterThan(1);
  return frames;
}

const MOVES = {
  'a Deal Breaker': async (page: Page) => {
    await page.goto('/?scene=steal');
    await page.locator('[data-card="act-dealBreaker-1"]').tap({ position: { x: 20, y: 40 } });
    await page.waitForTimeout(350);
    await page.locator('.choice.primary').tap();
    return () => page.getByRole('button', { name: /^Cleo's Orange/ }).tap();
  },
  'a payment of five': async (page: Page) => {
    await page.goto('/?scene=bigPay');
    await page.waitForTimeout(350);
    return () => page.getByRole('button', { name: 'Pay 5M' }).tap();
  },
};

for (const [name, prepare] of Object.entries(MOVES)) {
  test(`${name} stays smooth on a slow phone`, async ({ page }) => {
    const act = await prepare(page);
    await page.waitForTimeout(500);
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const frames = await framesDuring(page, act, name);
    const slow = frames.filter((ms) => ms > 34).length;
    console.log(`${name}: ${frames.length} frames, ${slow} slow, longest ${Math.round(Math.max(...frames))} ms`);
    expect(slow / frames.length).toBeLessThanOrEqual(0.1);
  });
}
