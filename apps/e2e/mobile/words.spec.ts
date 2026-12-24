import { expect, test, type Page } from '@playwright/test';

test.use({ viewport: { width: 740, height: 360 } });

for (const lang of ['tr', 'en']) {
  test(`every word on every card has room (${lang})`, async ({ page }) => {
    await page.goto(`/?cards&lang=${lang}`);
    await expect(page.locator('[data-card]')).toHaveCount(107);
    const problems = await page.evaluate(async () => {
      await document.fonts.ready;
      const found = new Set<string>();
      for (const card of document.querySelectorAll('[data-card]')) {
        const edge = card.querySelector('svg')!.getBoundingClientRect();
        // Pills and badges are drawn around their words; a word must stay on its own shape.
        const words = [...card.querySelectorAll('text')].map((t) => ({ text: t.textContent!, r: t.getBoundingClientRect() }));
        words.forEach((a, i) => {
          if (a.r.left < edge.left + 5 || a.r.right > edge.right - 5) found.add(`"${a.text}" leaves the card`);
          for (const b of words.slice(i + 1)) {
            const x = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
            // Line boxes are taller than their letters, so rows may share a few pixels.
            const y = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
            if (x > 0 && y > Math.min(a.r.height, b.r.height) * 0.4) found.add(`"${a.text}" meets "${b.text}"`);
          }
          const near = [...card.querySelectorAll('circle, rect[rx="16"], rect[rx="12"], rect[rx="11"]')].map((s) => s.getBoundingClientRect());
          for (const s of near) {
            const inside = (s.left + s.right) / 2 > a.r.left && (s.left + s.right) / 2 < a.r.right && (s.top + s.bottom) / 2 > a.r.top && (s.top + s.bottom) / 2 < a.r.bottom;
            const x = Math.min(a.r.right, s.right) - Math.max(a.r.left, s.left);
            const y = Math.min(a.r.bottom, s.bottom) - Math.max(a.r.top, s.top);
            if (inside && a.r.width > s.width) found.add(`"${a.text}" is wider than its shape`);
            else if (!inside && x > 1 && x < a.r.width - 1 && y > 6) found.add(`"${a.text}" runs into a shape`);
          }
        });
      }
      const oval = document.querySelector('[data-card="back"] ellipse')!.getBoundingClientRect();
      for (const t of document.querySelectorAll('[data-card="back"] text')) {
        const r = t.getBoundingClientRect();
        // The line box is taller than its capitals: measure at the capitals' height.
        const [top, bottom] = [r.top + r.height * 0.22, r.bottom - r.height * 0.22];
        const outside = [r.left, r.right].some((x) => [top, bottom].some((y) => Math.hypot((x - (oval.left + oval.right) / 2) / (oval.width / 2), (y - (oval.top + oval.bottom) / 2) / (oval.height / 2)) > 1));
        if (outside) found.add(`"${t.textContent}" leaves the oval`);
      }
      return [...found];
    });
    expect(problems).toEqual([]);
  });
}

/** Buttons and one-line texts whose words are cut off. */
const cutOff = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('button:not(.tile, .hand-card, .chip, .bank), .chip-name, .narrator, .empty')]
      .filter((el) => el.offsetParent && (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1))
      .map((el) => el.textContent),
  );

test('no Turkish button cuts its words off', async ({ page }) => {
  for (const [scene, cards] of [['crowded', ['rent-any-1', 'act-dealBreaker-1', 'wild-any-1', 'money-10-1']], ['rent', ['rent-any-1']], ['steal', ['act-forcedDeal-1', 'wild-red-yellow-1']], ['pay', []], ['attacked', []], ['countered', []], ['discard', []]] as const) {
    await page.goto(`/?scene=${scene}&lang=tr`);
    await page.locator('.hand-card').first().waitFor();
    await page.waitForTimeout(350);
    expect(await cutOff(page), scene).toEqual([]);
    for (const card of cards) {
      await page.locator(`.hand-card[data-card="${card}"]`).tap({ position: { x: 20, y: 30 } });
      await page.waitForTimeout(350);
      expect(await cutOff(page), `${scene}: ${card}`).toEqual([]);
      if (card.startsWith('rent')) {
        await page.locator('.choice.primary').tap();
        expect(await cutOff(page), `${scene}: ${card} colors`).toEqual([]);
      }
      await page.keyboard.press('Escape');
    }
  }
});
