/** Draws the pictures the phones and stores need. `node store/render.mjs icons`, from apps/mobile. */
import console from 'node:console';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import process from 'node:process';
import { BACK, FRONT, MONO } from './art/icon.mjs';

const root = resolve(import.meta.dirname, '..');
// Playwright belongs to the browser checks; it draws with the Chrome that is already installed.
const { chromium } = createRequire(resolve(root, '../e2e/package.json'))('@playwright/test');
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

const jobs = { icons };
const job = jobs[process.argv[2]];
if (!job) throw new Error(`Say what to draw: ${Object.keys(jobs).join(', ')}`);
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage();
  for (const picture of job) await draw(page, picture);
  console.log(`${job.length} pictures drawn`);
} finally {
  await browser.close();
}
