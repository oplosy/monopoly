/** The table behind the game, 1920x1080: navy felt, a walnut rail and a plank floor at dusk. The phone shows its middle two thirds. */
const PLANK = 98;
const TONES = ['#6b4128', '#5d3722', '#74482c', '#643c25', '#583320', '#6f452b'];

/** Wood: noise stretched along the grain, laid over whatever colour is there. */
const grain = (id, frequency, seed, strength) =>
  `<filter id="${id}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="${frequency}" numOctaves="4" seed="${seed}" result="n"/><feColorMatrix in="n" values="0 0 0 0 0.08  0 0 0 0 0.03  0 0 0 0 0.01  ${strength} ${strength / 2} 0 0 ${-strength * 0.62}" result="lines"/><feComposite in="lines" in2="SourceAlpha" operator="in" result="cut"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="cut"/></feMerge></filter>`;

const planks = Array.from({ length: 12 }, (_, i) => {
  const y = i * PLANK - 40;
  const joint = 180 + ((i * 743) % 1560);
  return `<g filter="url(#floor${i % 3})"><rect x="0" y="${y}" width="1920" height="${PLANK - 3}" fill="${TONES[i % TONES.length]}"/></g>
    <rect x="0" y="${y}" width="1920" height="2" fill="#ffc98a" opacity="0.14"/><rect x="0" y="${y + PLANK - 4}" width="1920" height="4" fill="#160a04" opacity="0.85"/>
    <rect x="${joint}" y="${y}" width="3" height="${PLANK - 3}" fill="#160a04" opacity="0.7"/>`;
}).join('');

/** A long round-ended table; each part is the one outside it, drawn smaller. */
const oval = (inset, attributes) =>
  `<rect x="${304 + inset}" y="${66 + inset}" width="${1312 - inset * 2}" height="${804 - inset * 2}" rx="${402 - inset}" ${attributes}/>`;

export const TABLE = `<defs>
  ${grain('floor0', '0.0035 0.13', 4, 1.5)}${grain('floor1', '0.0028 0.16', 19, 1.4)}${grain('floor2', '0.0042 0.12', 33, 1.5)}${grain('walnut', '0.012 0.035', 8, 1.3)}
  <filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="26"/></filter>
  <filter id="edge" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="11"/></filter>
  <filter id="weave" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="0.7 0.55" numOctaves="2" seed="5" result="n"/><feColorMatrix in="n" values="0 0 0 0 0.75  0 0 0 0 0.85  0 0 0 0 1  0.3 0 0 0 -0.14" result="fibres"/><feComposite in="fibres" in2="SourceAlpha" operator="in" result="cut"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="cut"/></feMerge></filter>
  <radialGradient id="felt" gradientUnits="userSpaceOnUse" cx="960" cy="360" r="720"><stop offset="0" stop-color="#1f447f"/><stop offset="0.45" stop-color="#133266"/><stop offset="1" stop-color="#091b41"/></radialGradient>
  <linearGradient id="rail" x1="0" y1="0" x2="0.25" y2="1"><stop offset="0" stop-color="#8a5130"/><stop offset="0.5" stop-color="#613419"/><stop offset="1" stop-color="#43210f"/></linearGradient>
  <radialGradient id="dusk" cx="82%" cy="6%" r="95%"><stop offset="0" stop-color="#ffb35c" stop-opacity="0.5"/><stop offset="0.45" stop-color="#ff9a3d" stop-opacity="0.12"/><stop offset="1" stop-color="#0b0a1c" stop-opacity="0.55"/></radialGradient>
  <clipPath id="top">${oval(44, '')}</clipPath>
</defs>
<rect width="1920" height="1080" fill="#5d3722"/>${planks}<rect width="1920" height="1080" fill="url(#dusk)"/>
<g transform="translate(-14 34)">${oval(-4, 'fill="#0a0402" opacity="0.8" filter="url(#soft)"')}</g>
<g filter="url(#walnut)">${oval(0, 'fill="url(#rail)"')}</g>
${oval(2, 'fill="none" stroke="#e9a56b" stroke-opacity="0.45" stroke-width="3"')}
${oval(41, 'fill="none" stroke="#1d0d05" stroke-width="7"')}
${oval(37, 'fill="none" stroke="#f0b27a" stroke-opacity="0.5" stroke-width="2"')}
<g filter="url(#weave)">${oval(44, 'fill="url(#felt)"')}</g>
<g clip-path="url(#top)">${oval(40, 'fill="none" stroke="#030a1d" stroke-width="30" opacity="0.75" filter="url(#edge)"')}</g>
${oval(66, 'fill="none" stroke="#f2c81f" stroke-opacity="0.3" stroke-width="2.5"')}`;
