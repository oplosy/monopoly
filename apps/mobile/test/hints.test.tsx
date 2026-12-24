// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { makeState } from '@deal-city/engine/testing';
import type { GameState } from '@deal-city/engine';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '../src/App';
import { dueHint, HINT_IDS, type HintId } from '../src/hints';
import { serializeSave } from '../src/match/save';
import { scene } from '../src/scenes';
import { createStore } from '../src/store';
import { button, handCard, settle, tap } from './dom';
import { saved } from './table';

const calm = { myTurn: true, busy: false, sheet: 'none', canBankOrPlay: false } as const;

describe('dueHint', () => {
  it('gives each hint at its moment', () => {
    expect(dueHint(calm, [])).toBe('goal');
    expect(dueHint(calm, ['goal'])).toBe('plays');
    expect(dueHint(calm, ['goal', 'plays'])).toBeNull();
    expect(dueHint({ ...calm, sheet: 'card', canBankOrPlay: true }, [])).toBe('bank');
    expect(dueHint({ ...calm, sheet: 'card' }, [])).toBeNull();
    expect(dueHint({ ...calm, myTurn: false, sheet: 'pay' }, [])).toBe('pay');
  });

  it('keeps quiet while cards fly, on a bot’s turn, and behind other sheets', () => {
    expect(dueHint({ ...calm, busy: true }, [])).toBeNull();
    expect(dueHint({ ...calm, myTurn: false }, [])).toBeNull();
    expect(dueHint({ ...calm, sheet: 'other' }, [])).toBeNull();
    expect(dueHint({ ...calm, sheet: 'pay' }, HINT_IDS)).toBeNull();
  });
});

describe('at the table', () => {
  let data: Map<string, string>;
  beforeEach(() => void (data = new Map([['match', serializeSave(scene('start'))]])));
  const seen = () => (JSON.parse(data.get('settings') ?? '{"hints":[]}') as { hints: HintId[] }).hints;
  const press = (name: string) => tap(screen.getByRole('button', { name }));

  async function play(state?: GameState) {
    if (state) data.set('match', serializeSave(saved(state)));
    const storage = {
      get: async (key: string) => data.get(key) ?? null,
      set: async (key: string, value: string) => void data.set(key, value),
      remove: async (key: string) => void data.delete(key),
    };
    render(<App store={createStore(storage)} />);
    await settle();
    await press('Continue');
  }

  it('leads through the first turn', async () => {
    await play();
    expect(screen.getByRole('note')).toHaveTextContent('three complete sets');
    await press('Got it');
    expect(screen.getByRole('note')).toHaveTextContent('up to three cards');
    // Playing on is as good as "Got it".
    fireEvent.click(handCard('act-passGo-1'));
    await settle();
    expect(screen.getByRole('note')).toHaveTextContent('Bank it');
    await tap(button(/Payday/));
    expect(seen()).toEqual(['goal', 'plays', 'bank']);
  });

  it('explains paying with the first bill', async () => {
    await play(scene('pay').state);
    expect(screen.getByRole('note')).toHaveTextContent('no change');
    await tap(button(/^Pay/));
    expect(seen()).toEqual(['pay']);
  });

  it('can be skipped, and shown again from How to play and Settings', async () => {
    await play();
    await press('Skip hints');
    expect(screen.queryByRole('note')).toBeNull();
    expect(seen()).toEqual([...HINT_IDS]);
    await press('Menu');
    await tap(button('Home'));
    await press('How to play');
    expect(screen.getByRole('main')).toHaveTextContent('Set Raid');
    await press('Show hints again');
    expect(seen()).toEqual([]);
    await press('Back');
    await press('Settings');
    expect(screen.getByRole('button', { name: 'Show hints again' })).toBeDisabled();
  });

  it('stays out of ready-made tables', async () => {
    render(<App open={saved(makeState({ players: [{ id: 'me', hand: ['money-1-1'] }, { id: 'bora' }] }))} />);
    await settle();
    expect(screen.queryByRole('note')).toBeNull();
  });
});
