import type { Language } from './index';

/** Public: the stores, the app and the web page all show it. `store/site.mjs` and `store/render.mjs check` refuse to pass without it. */
export const CONTACT_EMAIL = '';
/** The page `store/site.mjs` writes. */
export const PRIVACY_URL = 'https://oplosy.github.io/deedcards/';

interface Policy {
  title: string;
  updated: string;
  paragraphs: string[];
  contact: string;
}

/** Every claim here must stay true of the code: what is kept is in `store.ts`, `calm.ts` and the shared sound settings. */
export const PRIVACY: Record<Language, Policy> = {
  en: {
    title: 'Privacy policy',
    updated: 'Deed Rush. Last changed on 24 December 2026.',
    paragraphs: [
      'Deed Rush does not collect, share or sell any information about you or anyone who plays it, children included. It has no account, no ads, no tracking and nothing to buy.',
      'The game plays without the internet. It sends nothing from your phone.',
      'Your player name, character, settings and saved game are kept only on your phone. Remove the app and they are removed with it. If your phone makes its own backups, such as iCloud, a copy may be in your backup; we cannot see it.',
      'The store you got the game from may collect its own statistics, such as downloads and crashes, under its own privacy policy.',
      'If this policy ever changes, the new text and its date will be here.',
    ],
    contact: 'Questions:',
  },
  tr: {
    title: 'Gizlilik politikası',
    updated: 'Tapu Kapmaca. Son değişiklik: 24 Aralık 2026.',
    paragraphs: [
      'Tapu Kapmaca, çocuklar dahil hiçbir oyuncu hakkında bilgi toplamaz, paylaşmaz ve satmaz. Oyunda hesap, reklam, izleme ve satın alma yoktur.',
      'Oyun internetsiz oynanır. Telefonundan dışarı hiçbir şey göndermez.',
      'Oyuncu adın, karakterin, ayarların ve kayıtlı oyunun yalnızca telefonunda durur. Uygulamayı silersen onlar da silinir. Telefonun iCloud gibi kendi yedeğini alıyorsa yedeğinde bir kopya bulunabilir; biz onu göremeyiz.',
      'Oyunu indirdiğin mağaza, indirme ve çökme sayısı gibi kendi istatistiklerini kendi gizlilik politikasına göre toplayabilir.',
      'Bu politika değişirse yeni metin ve tarihi burada yer alır.',
    ],
    contact: 'Soruların için:',
  },
};
