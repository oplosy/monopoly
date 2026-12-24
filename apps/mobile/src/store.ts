import { CHARACTERS } from '@deal-city/table-ui/avatars';
import { HINT_IDS, type HintId } from './hints';
import { parseSave, serializeSave, type ParsedSave } from './match/save';
import type { SavedMatch } from './match/types';
import type { Language } from './words';

export const NAME_MAX = 12;

export interface Settings {
  /** Null follows the phone. */
  language: Language | null;
  /** Empty shows as "You", in the language of the moment. */
  name: string;
  character: number;
  /** Hints already shown. */
  hints: HintId[];
}
export const DEFAULTS: Settings = { language: null, name: '', character: 0, hints: [] };

/** What Capacitor Preferences offers, without its option objects. */
export interface KeyValue {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
  remove(key: string): Promise<void>;
}

export interface Store {
  load(): Promise<{ settings: Settings; saved: ParsedSave | null }>;
  /** Null when there is no game to continue any more. */
  saveMatch(save: SavedMatch | null): void;
  saveSettings(settings: Settings): void;
}

/** Everything the app keeps on the phone. Nothing here throws: a game goes on even when it cannot be saved. */
export function createStore(storage: KeyValue): Store {
  const match = lane(storage, 'match');
  const settings = lane(storage, 'settings');
  const read = (key: string) =>
    storage.get(key).catch((err: unknown) => {
      console.error(`reading ${key} failed`, err);
      return null;
    });
  return {
    async load() {
      const [stored, raw] = await Promise.all([read('settings'), read('match')]);
      return { settings: parseSettings(stored), saved: raw === null ? null : parseSave(raw) };
    },
    saveMatch: (save) => match(save && serializeSave(save)),
    saveSettings: (next) => settings(JSON.stringify(next)),
  };
}

/** Writes one key, one write at a time. Only the newest value waits, so the last one always wins. */
function lane(storage: KeyValue, key: string): (value: string | null) => void {
  let waiting: { value: string | null } | null = null;
  let writing = false;
  async function write() {
    writing = true;
    while (waiting) {
      const { value } = waiting;
      waiting = null;
      try {
        await (value === null ? storage.remove(key) : storage.set(key, value));
      } catch (err) {
        console.error(`saving ${key} failed`, err);
      }
    }
    writing = false;
  }
  return (value) => {
    waiting = { value };
    if (!writing) void write();
  };
}

export const cleanName = (name: string): string => name.trim().slice(0, NAME_MAX).trim();

function parseSettings(raw: string | null): Settings {
  let data: Partial<Record<keyof Settings, unknown>> = {};
  try {
    data = (JSON.parse(raw ?? '{}') as typeof data | null) ?? {};
  } catch {
    // Cut short or edited: start from the defaults.
  }
  const { language, name, character, hints } = data;
  return {
    language: language === 'en' || language === 'tr' ? language : DEFAULTS.language,
    name: typeof name === 'string' ? cleanName(name) : DEFAULTS.name,
    character: Number.isInteger(character) && CHARACTERS[character as number] ? (character as number) : DEFAULTS.character,
    hints: Array.isArray(hints) ? HINT_IDS.filter((id) => hints.includes(id)) : [],
  };
}
