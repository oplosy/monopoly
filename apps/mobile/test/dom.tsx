import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';
import type { Intent } from '@deal-city/engine';
import { App } from '../src/App';
import { scene, type SceneName } from '../src/scenes';
import * as matches from '../src/match/local-match';
import type { LocalMatch } from '../src/match/local-match';
import type { SavedMatch } from '../src/match/types';

beforeEach(() => {
  vi.useFakeTimers();
  // jsdom has no matchMedia: not a phone, so no full screen.
  window.matchMedia = (() => ({ matches: false })) as unknown as typeof window.matchMedia;
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

/** Lets a sheet that just opened start taking taps, without waiting long enough for a bot to move. */
export const settle = () => act(() => vi.advanceTimersByTimeAsync(310));

export async function tap(el: Element): Promise<void> {
  fireEvent.click(el);
  await settle();
}

/** The whole app on a ready-made table, with the match behind it and every intent the table sent. */
export async function openScene(from: SceneName | SavedMatch) {
  const open = typeof from === 'string' ? scene(from) : from;
  const sent: Intent[] = [];
  let match!: LocalMatch;
  const create = matches.createLocalMatch;
  vi.spyOn(matches, 'createLocalMatch').mockImplementation((options) => {
    const m = create({ ...options, random: () => 0.5 });
    const send = m.send;
    m.send = (intent) => {
      sent.push(intent);
      return send(intent);
    };
    return (match = m);
  });
  render(<App open={open} />);
  await settle();
  return { sent, match: () => match, view: () => match.current().view };
}

export const handCard = (id: string) => document.querySelector(`.hand-card[data-card="${id}"]`)!;
export const sheet = () => screen.getByRole('dialog');
export const button = (name: string | RegExp) => within(sheet()).getByRole('button', { name });
export const tile = (name: RegExp) => screen.getByRole('button', { name });
