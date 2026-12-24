import { expect, test, type Page } from '@playwright/test';

test.use({ viewport: { width: 740, height: 360 } });

const hand = (page: Page) => page.locator('.hand-card').evaluateAll((cards) => cards.map((c) => c.getAttribute('data-card')));

/** Everything a page shows is on the screen, and its buttons are large enough and apart. */
async function expectTidy(page: Page, what: string) {
  const problems = await page.evaluate(() => {
    const found: string[] = [];
    const parts = [...document.querySelectorAll<HTMLElement>('.screen button, .screen input, .screen h1, .screen .notice, .sheet button')].filter((el) => el.offsetParent);
    const boxes = parts.map((el) => ({ el, name: el.getAttribute('aria-label') ?? el.textContent, r: el.getBoundingClientRect() }));
    for (const { el, name, r } of boxes) {
      if (r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight) found.push(`${name} leaves the screen`);
      if (el.matches('button, input') && (r.width < 44 || r.height < 44)) found.push(`${name} is ${Math.round(r.width)}×${Math.round(r.height)}`);
      if (el.scrollWidth > el.clientWidth + 1) found.push(`${name} is cut off`);
    }
    if (!document.querySelector('.sheet')) {
      boxes.forEach((a, i) =>
        boxes.slice(i + 1).forEach((b) => {
          if (a.el.contains(b.el)) return;
          if (a.r.left < b.r.right && b.r.left < a.r.right && a.r.top < b.r.bottom && b.r.top < a.r.bottom) found.push(`${a.name} covers ${b.name}`);
        }),
      );
    }
    return found;
  });
  expect(problems, what).toEqual([]);
}

test('a Turkish game goes on after the app is closed', async ({ page }) => {
  await page.goto('/?seed=18&fast&lang=tr');
  await page.getByRole('button', { name: 'Oyna' }).tap();
  await page.getByRole('textbox', { name: 'Adın' }).fill('Muhammedalim');
  await page.getByRole('button', { name: '2', exact: true }).tap();
  await expectTidy(page, 'new game');
  await page.getByRole('button', { name: 'Başla' }).tap();
  await page.locator('.hand-card.tone-playable').first().tap({ position: { x: 20, y: 30 } });
  await page.waitForTimeout(350);
  await page.locator('.choice').last().tap();
  await expect(page.locator('.flight')).toHaveCount(0);
  await expect(page.locator('.plays .is-left')).toHaveCount(2);
  const before = await hand(page);
  await page.reload();
  await expectTidy(page, 'home');
  await page.getByRole('button', { name: 'Devam et' }).tap();
  await expect(page.locator('.plays .is-left')).toHaveCount(2);
  expect(await hand(page)).toEqual(before);
});

test('every page fits a short phone', async ({ page }) => {
  await page.setViewportSize({ width: 740, height: 320 });
  await page.addInitScript(() => sessionStorage.getItem('seen') ?? (localStorage.setItem('CapacitorStorage.match', '{"format":2}'), sessionStorage.setItem('seen', '1')));
  await page.goto('/?lang=tr');
  await expect(page.getByRole('status')).toBeVisible();
  await expectTidy(page, 'home with a notice');
  await page.getByRole('button', { name: 'Ayarlar' }).tap();
  await expectTidy(page, 'settings');
});
