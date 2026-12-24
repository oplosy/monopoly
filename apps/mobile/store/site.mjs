/** Writes the public privacy page, both languages on one page, to store/site/index.html. From apps/mobile: `node store/site.mjs`. */
import console from 'node:console';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { CONTACT_EMAIL, PRIVACY } from '../src/words/privacy.ts';

const policy = (lang, email) => {
  const { title, updated, paragraphs, contact } = PRIVACY[lang];
  return `<article lang="${lang}" id="${lang}">
<h1>${title}</h1>
<p><small>${updated}</small></p>
${paragraphs.map((text) => `<p>${text}</p>`).join('\n')}
<p>${contact} <a href="mailto:${email}">${email}</a></p>
</article>`;
};

export const page = (email) => `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Deed Rush / Tapu Kapmaca: ${PRIVACY.en.title}</title>
<style>
body { max-width: 40rem; margin: 0 auto; padding: 1.5rem; font: 1.05rem/1.6 system-ui, sans-serif; color: #14203a; background: #fbf7ee; overflow-wrap: anywhere; }
article + article { margin-top: 3rem; border-top: 1px solid #b9b3a4; }
a { color: #1a4fa3; }
</style>
<nav><a href="#en" lang="en">English</a> · <a href="#tr" lang="tr">Türkçe</a></nav>
${policy('en', email)}
${policy('tr', email)}
</html>
`;

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!CONTACT_EMAIL) throw new Error('Set CONTACT_EMAIL in src/words/privacy.ts first');
  const file = resolve(dirname(fileURLToPath(import.meta.url)), 'site/index.html');
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, page(CONTACT_EMAIL));
  console.log(`Wrote ${file}`);
}
