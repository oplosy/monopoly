import { afterEach, describe, expect, it, vi } from 'vitest';
import { makeState } from '@deal-city/engine/testing';
import { createStore, DEFAULTS, type KeyValue } from '../src/store';
import { serializeSave } from '../src/match/save';
import { saved } from './table';

afterEach(() => void vi.restoreAllMocks());

/** Storage whose writes finish only when told to. */
function slowStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  const waiting: (() => void)[] = [];
  const later = (run: () => void) => new Promise<void>((done) => void waiting.push(() => (run(), done())));
  const storage: KeyValue = {
    get: async (key) => data.get(key) ?? null,
    set: (key, value) => later(() => void data.set(key, value)),
    remove: (key) => later(() => void data.delete(key)),
  };
  const finish = async () => {
    while (waiting.length) {
      waiting.pop()!();
      await new Promise((r) => setTimeout(r));
    }
  };
  return { storage, data, finish };
}
const game = (playsLeft: number) => saved(makeState({ players: [{ id: 'me' }, { id: 'bora' }], playsLeft }));

describe('the saved match', () => {
  it('ends as the newest one, however slow the storage is', async () => {
    const { storage, data, finish } = slowStorage();
    const store = createStore(storage);
    [3, 2, 1].forEach((n) => store.saveMatch(game(n)));
    await finish();
    expect(data.get('match')).toBe(serializeSave(game(1)));
  });

  it('does not come back after the game is over', async () => {
    const { storage, data, finish } = slowStorage();
    const store = createStore(storage);
    store.saveMatch(game(3));
    store.saveMatch(null);
    await finish();
    expect(data.has('match')).toBe(false);
  });

  it('is written again after a write that failed', async () => {
    const said = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { storage, data, finish } = slowStorage();
    const set = storage.set;
    storage.set = vi.fn(set).mockRejectedValueOnce(new Error('full'));
    const store = createStore(storage);
    store.saveMatch(game(3));
    await new Promise((r) => setTimeout(r));
    store.saveMatch(game(2));
    await finish();
    expect(said).toHaveBeenCalledOnce();
    expect(data.get('match')).toBe(serializeSave(game(2)));
  });
});

describe('loading', () => {
  it('starts afresh when the storage cannot be read', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { storage } = slowStorage();
    storage.get = () => Promise.reject(new Error('blocked'));
    expect(await createStore(storage).load()).toEqual({ settings: DEFAULTS, saved: null });
  });

  it('keeps the settings it can use and replaces the rest', async () => {
    const settings = { language: 'fr', name: '  Ada Lovelace the First ', character: 99, hints: ['goal', 7, 'nonsense'] };
    const { storage } = slowStorage({ settings: JSON.stringify(settings) });
    expect((await createStore(storage).load()).settings).toEqual({ language: null, name: 'Ada Lovelace', character: 0, hints: ['goal'] });
    const { storage: odd } = slowStorage({ settings: JSON.stringify({ character: '1' }) });
    expect((await createStore(odd).load()).settings.character).toBe(0);
    const { storage: broken } = slowStorage({ settings: '{"lang' });
    expect((await createStore(broken).load()).settings).toEqual(DEFAULTS);
  });
});
