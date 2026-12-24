/** Draws the pictures the phones and stores need, and checks the listings. From apps/mobile: `node store/render.mjs icons | table | shots | feature | check`. */
/* global addEventListener, document -- used inside the drawn page */
import console from 'node:console';
import { Buffer } from 'node:buffer';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import process from 'node:process';
import { build, preview } from 'vite';
import { BACK, FRONT, MONO } from './art/icon.mjs';
import { CONTACT_EMAIL } from '../src/words/privacy.ts';
import { TABLE } from './art/table.mjs';

const root = resolve(import.meta.dirname, '..');
// Playwright belongs to the browser checks; it draws with the Chrome that is already installed.
const { chromium } = createRequire(resolve(root, '../e2e/package.json'))('@playwright/test');
const SHOTS = resolve(root, 'store/shots');
const RES = 'android/app/src/main/res';
const DENSITIES = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
/** What a launcher shows of the canvas: the middle 72 of 108. */
const SHOWN = '18 18 72 72';

const icons = [
  ...Object.entries(DENSITIES).flatMap(([name, scale]) => [
    { file: `${RES}/mipmap-${name}/ic_launcher_background.png`, size: 108 * scale, art: BACK },
    { file: `${RES}/mipmap-${name}/ic_launcher_foreground.png`, size: 108 * scale, art: FRONT, clear: true },
    { file: `${RES}/mipmap-${name}/ic_launcher_monochrome.png`, size: 108 * scale, art: MONO, clear: true },
  ]),
  { file: 'ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png', size: 1024, art: BACK + FRONT, box: SHOWN },
  ...[1, 2, 3].map((scale) => ({
    file: `ios/App/App/Assets.xcassets/LaunchIcon.imageset/LaunchIcon@${scale}x.png`, size: 120 * scale, art: BACK + FRONT, box: SHOWN, clear: true, round: '22%',
  })),
  // Google wants a transparency channel, which Chrome leaves out of a solid picture: so one corner pixel, which Google rounds off anyway, is left out.
  { file: 'store/listing/icon-512.png', size: 512, art: BACK + FRONT, box: SHOWN, clear: true, corner: true },
];

async function draw(page, { file, size, art, box = '0 0 108 108', clear = false, round = '0', corner = false }) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" style="display:block;width:${size}px;height:${size}px;border-radius:${round}">${art}</svg>`);
  if (corner) await page.addStyleTag({ content: 'svg { clip-path: polygon(1px 0, 100% 0, 100% 100%, 0 100%, 0 1px, 1px 1px) }' });
  const png = await page.screenshot({ omitBackground: clear });
  const [width, height, colorType] = [png.readUInt32BE(16), png.readUInt32BE(20), png[25]];
  if (width !== size || height !== size) throw new Error(`${file}: ${width}x${height}, not ${size}`);
  if ((colorType === 6) !== clear) throw new Error(`${file}: transparency is ${colorType === 6 ? 'there' : 'missing'}`);
  mkdirSync(dirname(resolve(root, file)), { recursive: true });
  writeFileSync(resolve(root, file), png);
}

const LANGUAGES = ['en', 'tr'];
/** The six moments the listings show. Each opens a ready-made table and does what a player would. */
const MOMENTS = [
  { name: '1-table', scene: 'busy' },
  { name: '2-card', scene: 'busy', act: (page) => card(page, 'rent-any-1') },
  { name: '3-attacked', scene: 'attacked' },
  { name: '4-pay', scene: 'pay' },
  { name: '5-raid', scene: 'steal', act: aimRaid },
  { name: '6-win', scene: 'won' },
];
/** Screen sizes in CSS pixels; the picture has `scale` times as many. The phones' own margins are drawn as on the phone. */
const SCREENS = [
  { name: 'google', width: 960, height: 540, scale: 2, safe: {} },
  { name: 'iphone-large', width: 956, height: 440, scale: 3, safe: { left: 62, right: 62, bottom: 21 } },
  { name: 'iphone-medium', width: 874, height: 402, scale: 3, safe: { left: 62, right: 62, bottom: 21 } },
];
const PIXELS = Object.fromEntries(SCREENS.map((s) => [s.name, [s.width * s.scale, s.height * s.scale]]));

async function card(page, id) {
  await page.locator(`.hand-card[data-card="${id}"]`).click({ position: { x: 20, y: 40 } });
}

/** A set is being chosen: the one that can be taken glows. */
async function aimRaid(page) {
  await card(page, 'act-dealBreaker-1');
  await page.waitForTimeout(600); // A sheet ignores taps while it opens.
  await page.locator('.choice.primary').click();
  await page.locator('.sheet').waitFor({ state: 'detached' });
}

/** The scenes build, served only on this computer and only while drawing. */
async function withScenes(run) {
  const outDir = mkdtempSync(join(tmpdir(), 'scenes-'));
  await build({ root, mode: 'scenes', logLevel: 'warn', build: { outDir, emptyOutDir: true } });
  const server = await preview({ root, logLevel: 'warn', build: { outDir }, preview: { host: '127.0.0.1', port: 5199, strictPort: true } });
  try {
    await run('http://127.0.0.1:5199');
  } finally {
    await server.close();
    rmSync(outDir, { recursive: true });
  }
}

async function shots(browser) {
  rmSync(SHOTS, { recursive: true, force: true }); // An old picture must not pass the check for a new one.
  await withScenes(async (url) => {
    const pictures = SCREENS.flatMap((screen) => LANGUAGES.flatMap((lang) => MOMENTS.map((moment) => ({ screen, lang, moment }))));
    const drawNext = async () => {
      for (let next = pictures.shift(); next; next = pictures.shift()) {
        const { screen, lang, moment } = next;
        const page = await browser.newPage({ viewport: { width: screen.width, height: screen.height }, deviceScaleFactor: screen.scale, hasTouch: true });
        await page.addInitScript((safe) => {
          addEventListener('DOMContentLoaded', () => Object.entries(safe).forEach(([side, px]) => document.documentElement.style.setProperty(`--safe-area-inset-${side}`, `${px}px`)));
        }, screen.safe);
        await page.goto(`${url}/?scene=${moment.scene}&lang=${lang}`);
        await page.locator('.hand, .sheet').first().waitFor();
        await page.evaluate(() => document.fonts.ready);
        await moment.act?.(page);
        await page.waitForTimeout(1500); // Cards and sheets come to rest.
        const file = resolve(SHOTS, lang, screen.name, `${moment.name}.jpg`);
        await page.screenshot({ path: file, type: 'jpeg', quality: 90 });
        await page.close();
      }
    };
    await Promise.all([drawNext(), drawNext(), drawNext()]);
  });
}

const FEATURED = [
  ['prop-red-1', 590, 92, -14],
  ['act-dealBreaker-1', 778, 92, 13],
  ['prop-green-1', 684, 62, -1],
];
async function feature(browser) {
  await withScenes(async (url) => {
    for (const lang of LANGUAGES) {
      const page = await browser.newPage({ viewport: { width: 1024, height: 500 } });
      await page.goto(`${url}/?cards&lang=${lang}`);
      await page.locator('[data-card="back"]').waitFor();
      await page.evaluate(async ({ cards, name }) => {
        const drawn = cards.map(([id, x, y, turn]) => {
          const art = document.querySelector(`[data-card="${id}"] svg`).cloneNode(true);
          art.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:190px;transform:rotate(${turn}deg);border-radius:12px;box-shadow:0 14px 34px #0009`;
          return art;
        });
        const sign = document.createElement('div');
        sign.textContent = name;
        sign.style.cssText = `position:absolute;left:72px;top:0;height:500px;width:520px;display:flex;align-items:center;font:800 104px/0.98 'Bricolage Grotesque';color:#fff;letter-spacing:-2px`;
        const stage = document.createElement('main');
        stage.style.cssText = `position:fixed;inset:0;overflow:hidden;background:radial-gradient(circle at 74% 45%, #2a58b8, #0b2147 62%)`;
        stage.append(sign, ...drawn);
        document.body.replaceChildren(stage);
        await document.fonts.load("800 104px 'Bricolage Grotesque'");
      }, { cards: FEATURED, name: listing(lang)['google.name'].split(':')[0] });
      await page.screenshot({ path: resolve(SHOTS, lang, 'feature.jpg'), type: 'jpeg', quality: 92 });
      await page.close();
    }
  });
}

/** The parts of a listing by their heading. */
function listing(lang) {
  const parts = readFileSync(resolve(root, 'store/listing', `${lang}.md`), 'utf8').split(/^## /m).slice(1);
  return Object.fromEntries(parts.map((part) => [part.slice(0, part.indexOf('\n')).trim(), part.slice(part.indexOf('\n')).trim()]));
}

const LIMITS = {
  'google.name': 30, 'google.short': 80, 'google.full': 4000,
  'apple.name': 30, 'apple.subtitle': 30, 'apple.keywords': 100, 'apple.description': 4000,
};
const BORROWED = /monopoly|hasbro|\buno\b|deal city|deal breaker|just say no|sly deal|forced deal|debt collector|my birthday|double the rent/i;

function jpegSize(file) {
  const data = readFileSync(file);
  for (let at = 2; at < data.length; at += 2 + data.readUInt16BE(at + 2)) {
    if (data[at + 1] >= 0xc0 && data[at + 1] <= 0xc2) return [data.readUInt16BE(at + 7), data.readUInt16BE(at + 5)];
  }
  return [0, 0];
}

function check() {
  const faults = [];
  if (!CONTACT_EMAIL) faults.push('src/words/privacy.ts: no contact email');
  for (const lang of LANGUAGES) {
    const parts = listing(lang);
    for (const [key, limit] of Object.entries(LIMITS)) {
      const text = parts[key] ?? '';
      // Apple counts its keywords in bytes, so a Turkish letter can count twice.
      const length = key === 'apple.keywords' ? Buffer.byteLength(text) : text.length;
      if (length === 0 || length > limit) faults.push(`${lang} ${key}: ${length} of ${limit}`);
      if (BORROWED.test(text)) faults.push(`${lang} ${key}: "${text.match(BORROWED)[0]}"`);
    }
    const pictures = [['feature.jpg', [1024, 500]], ...SCREENS.flatMap((s) => MOMENTS.map((m) => [`${s.name}/${m.name}.jpg`, PIXELS[s.name]]))];
    for (const [name, size] of pictures) {
      const file = resolve(SHOTS, lang, name);
      const found = existsSync(file) ? jpegSize(file) : null;
      if (found?.join() !== size.join()) faults.push(`${lang} ${name}: ${found ? found.join('x') : 'missing'}`);
      else if (statSync(file).size > 8_000_000) faults.push(`${lang} ${name}: over 8 MB`);
    }
  }
  if (faults.length > 0) throw new Error(`Not ready for the stores:\n  ${faults.join('\n  ')}`);
  console.log('Texts and pictures fit both stores');
}

async function drawIcons(browser) {
  const page = await browser.newPage();
  for (const picture of icons) await draw(page, picture);
}

async function table(browser) {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.setContent(`<body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080" style="display:block">${TABLE}</svg>`);
  await page.screenshot({ path: resolve(root, 'public/table.jpg'), type: 'jpeg', quality: 84 });
}

const jobs = { icons: drawIcons, table, shots, feature };
const name = process.argv[2];
if (name === 'check') check();
else {
  if (!jobs[name]) throw new Error(`Say what to do: ${[...Object.keys(jobs), 'check'].join(', ')}`);
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    await jobs[name](browser);
    console.log(`${name}: drawn`);
  } finally {
    await browser.close();
  }
}
