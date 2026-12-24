/** The app's icon, drawn on Android's 108-unit canvas: what matters stays inside the middle 66. */
const NAVY = '#0b1a3a';
const GOLD = '#FFD84A';
const BUILDINGS = [
  [36, 58, 8, 26, '#E5383B'],
  [45, 52, 8, 32, '#1F7AE0'],
  [54, 61, 7, 24, '#2FA866'],
  [62, 55, 10, 30, '#F28C28'],
];

const star = (x, y, r, fill) => {
  const points = Array.from({ length: 10 }, (_, i) => {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const reach = i % 2 ? r * 0.45 : r;
    return `${(x + reach * Math.cos(angle)).toFixed(2)},${(y + reach * Math.sin(angle)).toFixed(2)}`;
  });
  return `<polygon points="${points.join(' ')}" fill="${fill}"/>`;
};
const windows = ([x, y, w], fill) => [0, 1, 2].map((k) => `<rect x="${x + w / 2 - 1.1}" y="${y + 3.4 + k * 6}" width="2.2" height="3" fill="${fill}"/>`).join('');
const inPlace = (art) => `<g transform="translate(54 54) scale(0.82) translate(-54 -54)">${art}</g>`;
const FRAME = '<clipPath id="inside"><rect x="36" y="26" width="36" height="56" rx="3"/></clipPath>';

export const BACK = `<radialGradient id="sun" cx="50%" cy="38%" r="75%"><stop offset="0" stop-color="#ffd95a"/><stop offset="1" stop-color="#f2a81f"/></radialGradient><rect width="108" height="108" fill="url(#sun)"/>`;

export const FRONT = inPlace(
  `<rect x="33" y="23" width="42" height="62" rx="5.5" fill="#14244f" stroke="${NAVY}" stroke-width="2"/>${FRAME}<g clip-path="url(#inside)">${star(54, 40, 9, GOLD)}` +
    BUILDINGS.map((b) => `<rect x="${b[0]}" y="${b[1]}" width="${b[2]}" height="${b[3]}" fill="${b[4]}"/>${windows(b, '#FFFDF6')}`).join('') +
    '</g>',
);

/** Android colours this one itself and reads only its transparency, so the windows are holes. */
export const MONO = inPlace(
  `<rect x="34" y="24" width="40" height="60" rx="5.5" fill="none" stroke="#000" stroke-width="3.4"/>${FRAME}<mask id="holes"><rect width="108" height="108" fill="#fff"/>${BUILDINGS.map((b) => windows(b, '#000')).join('')}</mask><g clip-path="url(#inside)">${star(54, 40, 9, '#000')}<g mask="url(#holes)">` +
    BUILDINGS.map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#000"/>`).join('') +
    '</g></g>',
);
