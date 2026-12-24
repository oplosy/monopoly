// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { MOTION_KEY, getMotion, reloadMotion } from '@deal-city/table-ui/motion';
import { makeState } from '@deal-city/engine/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/App';
import { serializeSave } from '../src/match/save';
import { scene } from '../src/scenes';
import { createStore, type KeyValue } from '../src/store';
import { setLanguage } from '../src/words';
import { PRIVACY, PRIVACY_URL } from '../src/words/privacy';
import { button, handCard, settle, tap } from './dom';
import { saved } from './table';

let data: Map<string, string>;
beforeEach(() => {
  data = new Map();
  localStorage.clear();
  reloadMotion();
});
afterEach(() => setLanguage('en'));

/** Starts the app as a phone does: everything it knows is in `data`. */
async function launch() {
  const storage: KeyValue = {
    get: async (key) => data.get(key) ?? null,
    set: async (key, value) => void data.set(key, value),
    remove: async (key) => void data.delete(key),
  };
  const shown = render(<App store={createStore(storage)} seed={18} />);
  await settle();
  return shown;
}
const press = (name: string | RegExp) => tap(screen.getByRole('button', { name }));
const hand = () => [...document.querySelectorAll('.hand-card')].map((c) => c.getAttribute('data-card'));
const keep = (name: Parameters<typeof scene>[0]) => data.set('match', serializeSave(scene(name)));

describe('home', () => {
  it('offers no game to continue before there is one', async () => {
    await launch();
    expect(screen.queryByRole('button', { name: 'Continue' })).toBeNull();
    for (const name of ['Play', 'Settings']) expect(screen.getByRole('button', { name })).toBeInTheDocument();
  });

  it('starts a game with my name and character, unlike any bot', async () => {
    await launch();
    await press('Play');
    await press('2');
    fireEvent.change(screen.getByRole('textbox', { name: 'Your name' }), { target: { value: ' bora ' } });
    await press('Bear');
    await press('Start');
    const { seats } = JSON.parse(data.get('match')!) as ReturnType<typeof scene>;
    expect(seats[0]).toMatchObject({ name: 'bora', avatar: 1, bot: false });
    expect(seats).toHaveLength(3);
    expect(new Set(seats.map((s) => s.name.toLowerCase())).size).toBe(3);
    expect(new Set(seats.map((s) => s.avatar)).size).toBe(3);
    expect(JSON.parse(data.get('settings')!)).toMatchObject({ name: 'bora', character: 1 });
  });

  it('continues the same table after leaving, and after the app was closed', async () => {
    const first = await launch();
    await press('Play');
    await press('Start');
    const before = hand();
    expect(before.length).toBeGreaterThan(0);
    await press('Menu');
    await tap(button('Home'));
    await press('Continue');
    expect(hand()).toEqual(before);
    first.unmount();
    await launch();
    await press('Continue');
    expect(hand()).toEqual(before);
  });

  it('asks before a new game takes the place of a saved one', async () => {
    keep('start');
    const before = data.get('match');
    await launch();
    await press('Play');
    await tap(button('Cancel'));
    expect(data.get('match')).toBe(before);
    await press('Play');
    await tap(button('Start a new game'));
    await press('Start');
    expect(data.get('match')).not.toBe(before);
  });

  it('forgets a game that was won, and leads on from it', async () => {
    const state = makeState({
      players: [
        {
          id: 'me',
          hand: ['prop-brown-2'],
          groups: [
            { color: 'brown', cards: ['prop-brown-1'] },
            { color: 'utility', cards: ['prop-utility-1', 'prop-utility-2'] },
            { color: 'darkBlue', cards: ['prop-darkBlue-1', 'prop-darkBlue-2'] },
          ],
        },
        { id: 'bora', hand: ['money-3-1'] },
      ],
    });
    data.set('match', serializeSave(saved(state)));
    await launch();
    await press('Continue');
    fireEvent.click(handCard('prop-brown-2'));
    await settle();
    await tap(button(/Brown/));
    await act(() => vi.advanceTimersByTimeAsync(5000));
    expect(data.has('match')).toBe(false);
    expect(button('Play again')).toBeInTheDocument();
    await tap(button('Home'));
    expect(screen.queryByRole('button', { name: 'Continue' })).toBeNull();
  });

  it.each([
    ['broken', '{"format":1', 'could not be opened'],
    ['newer', '{"format":2}', 'newer version'],
  ])('says so once when the save is %s', async (_name, raw, message) => {
    data.set('match', raw);
    const first = await launch();
    expect(screen.getByRole('status')).toHaveTextContent(message);
    expect(screen.queryByRole('button', { name: 'Continue' })).toBeNull();
    expect(data.has('match')).toBe(false);
    first.unmount();
    await launch();
    expect(screen.queryByRole('status')).toBeNull();
  });
});

describe('settings', () => {
  it('changes the language at once and remembers it', async () => {
    const first = await launch();
    await press('Settings');
    await press('Türkçe');
    expect(screen.getByRole('switch', { name: 'Ses' })).toBeInTheDocument();
    first.unmount();
    await launch();
    expect(screen.getByRole('button', { name: 'Ayarlar' })).toBeInTheDocument();
  });

  it('says when the phone turned animations off, and turns them on again', async () => {
    window.matchMedia = ((q: string) => ({ matches: q.includes('reduced-motion') })) as unknown as typeof window.matchMedia;
    const first = await launch();
    expect(getMotion()).toBe('off');
    expect(screen.getByRole('status')).toHaveTextContent('animations are off');
    await press('Turn on');
    expect(getMotion()).toBe('on');
    expect(localStorage.getItem(MOTION_KEY)).toBe('on');
    first.unmount();
    await launch();
    expect(getMotion()).toBe('on');
    expect(screen.queryByRole('status')).toBeNull();
  });
});

describe('privacy policy', () => {
  it('opens from Settings in the chosen language, and goes back there', async () => {
    await launch();
    await press('Settings');
    await press('Türkçe');
    await press('Gizlilik politikası');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Gizlilik politikası');
    for (const paragraph of PRIVACY.tr.paragraphs) expect(screen.getByText(paragraph)).toBeInTheDocument();
    await press('Geri');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Ayarlar');
  });

  it('opens its web page outside the app, so a game is never replaced', async () => {
    await launch();
    await press('Settings');
    await press('Privacy policy');
    const link = screen.getByRole('link', { name: PRIVACY_URL });
    expect(link).toHaveAttribute('href', PRIVACY_URL);
    expect(link).toHaveAttribute('target', '_blank');
  });
});
