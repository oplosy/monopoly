import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { chooseIntent } from '@deal-city/bot';
import { makeState, step } from '@deal-city/engine/testing';
import { createLocalMatch, randomSeed } from '../src/match/local-match';
import { SEATS, openTable, playOut, saved } from './table';

vi.mock('@deal-city/bot', async (original) => {
  const real = await original<typeof import('@deal-city/bot')>();
  return { chooseIntent: vi.fn(real.chooseIntent) };
});

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.mocked(chooseIntent).mockClear();
});

/** Bora's turn, with one obvious play: a property that can only go down. */
const borasTurn = () =>
  makeState({ players: [{ id: 'me', hand: ['money-1-1'] }, { id: 'bora', hand: ['prop-red-1'] }], turn: 'bora' });
const myTurn = () => makeState({ players: [{ id: 'me', hand: ['money-1-1', 'money-1-2'] }, { id: 'bora' }] });

describe('a match on this device', () => {
  it.each([2, 3])('plays whole games to a winner with %i players', async (players) => {
    for (let seed = 1; seed <= 20; seed++) {
      const table = openTable({ seats: SEATS.slice(0, players), seed });
      const winner = await playOut(table, seed);
      expect(SEATS.map((s) => s.playerId)).toContain(winner);
      expect(table.saves.at(-1)).toBeNull();
    }
  }, 60_000);

  it('never shows another hand', async () => {
    const table = openTable({ seats: SEATS, seed: 7 });
    let checked = 0;
    table.match.subscribe((update) => {
      // A finished game is saved as null, so there is no full state to compare its last update with.
      if (update.view.winner) return;
      const text = JSON.stringify(update);
      for (const p of table.state().players.filter((x) => x.id !== 'me')) {
        for (const card of p.hand) expect(text.includes(`"${card}"`), `${card} is in ${p.id}'s hand`).toBe(false);
        checked++;
      }
    });
    await playOut(table, 7);
    expect(checked).toBeGreaterThan(50);
  });

  it('saves a new game at once, before anyone moves', () => {
    expect(openTable({ seats: SEATS, seed: 1 }).saves).toHaveLength(1);
  });

  it('needs exactly one human seat', () => {
    expect(() => createLocalMatch({ from: { seats: SEATS.slice(1), seed: 1 } })).toThrow(/one human/);
  });

  it('seeds games with 8 random words', () => {
    expect(randomSeed()).toHaveLength(8);
    expect(randomSeed()).not.toEqual(randomSeed());
  });
});

describe('a bot thinking', () => {
  it('waits between 1 and 2 seconds and until the screen is idle', async () => {
    let idle = () => undefined as void;
    const { updates } = openTable(saved(borasTurn()), { whenIdle: () => new Promise((done) => (idle = done)), random: () => 0 });
    await vi.advanceTimersByTimeAsync(5000);
    expect(updates).toHaveLength(0);
    idle();
    await vi.advanceTimersByTimeAsync(999);
    expect(updates).toHaveLength(0);
    await vi.advanceTimersByTimeAsync(1);
    expect(updates).toHaveLength(1);

    const slow = openTable(saved(borasTurn()), { random: () => 0.999 });
    await vi.advanceTimersByTimeAsync(1990);
    expect(slow.updates).toHaveLength(0);
    await vi.advanceTimersByTimeAsync(10);
    expect(slow.updates).toHaveLength(1);
  });

  it('refuses a move that is not mine to make, and still moves', async () => {
    const { match, updates } = openTable(saved(borasTurn()));
    await vi.advanceTimersByTimeAsync(500);
    expect(await match.send({ type: 'endTurn' })).toEqual({ ok: false, error: 'notYourTurn' });
    await vi.advanceTimersByTimeAsync(1000);
    expect(updates).toHaveLength(1);
  });

  it('does nothing while paused, then moves once', async () => {
    const { match, updates } = openTable(saved(borasTurn()));
    await vi.advanceTimersByTimeAsync(1000);
    match.pause();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(updates).toHaveLength(0);
    match.resume();
    match.resume();
    await vi.advanceTimersByTimeAsync(1500);
    expect(updates).toHaveLength(1);
  });

  it('stays paused when the app hides while the screen is still animating', async () => {
    let idle = () => undefined as void;
    const { match, updates } = openTable(saved(borasTurn()), { whenIdle: () => new Promise((done) => (idle = done)) });
    match.pause();
    idle();
    await vi.advanceTimersByTimeAsync(5000);
    expect(updates).toHaveLength(0);
  });

  it('lets every bot answer a birthday', async () => {
    const state = makeState({
      players: [
        { id: 'me', hand: ['act-birthday-1', 'money-1-1'] },
        { id: 'bora', bank: ['money-2-1'] },
        { id: 'cleo', bank: ['money-2-2'] },
      ],
    });
    const { match } = openTable(saved(state));
    await match.send({ type: 'playBirthday', card: 'act-birthday-1' });
    await vi.advanceTimersByTimeAsync(4000);
    const { view } = match.current();
    expect(view.turn).toEqual({ playerId: 'me', playsLeft: 2, phase: 'play' });
    expect(view.players[0]!.bank).toEqual(expect.arrayContaining(['money-2-1', 'money-2-2']));
  });

  it('waits again after I answer during its pause, so moves do not overlap', async () => {
    const state = makeState({
      players: [
        { id: 'me', hand: ['money-1-1'], bank: ['money-2-1'] },
        { id: 'bora', hand: ['act-birthday-1'] },
        { id: 'cleo', bank: ['money-2-2'] },
      ],
      turn: 'bora',
    });
    const asked = step(state, 'bora', { type: 'playBirthday', card: 'act-birthday-1' });
    const { match, updates } = openTable(saved(asked));
    await vi.advanceTimersByTimeAsync(1490);
    await match.send({ type: 'pay', cards: ['money-2-1'] });
    await vi.advanceTimersByTimeAsync(1400);
    expect(updates).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(100);
    expect(updates).toHaveLength(2);
  });

  it('tells every listener of moves in order, though one answers a move with another', async () => {
    const state = makeState({ players: [{ id: 'me', hand: ['money-1-1', 'money-1-2'] }, { id: 'bora' }] });
    const match = createLocalMatch({ from: saved(state) });
    match.subscribe((u) => {
      if (u.view.hand.includes('money-1-2')) void match.send({ type: 'playToBank', card: 'money-1-2' });
    });
    const versions: number[] = [];
    match.subscribe((u) => versions.push(u.view.version));
    await match.send({ type: 'playToBank', card: 'money-1-1' });
    expect(versions).toHaveLength(2);
    expect(versions[0]).toBeLessThan(versions[1]!);
  });

  it('tells nobody more once a listener leaves', async () => {
    const state = makeState({ players: [{ id: 'me', hand: ['money-1-1'] }, { id: 'bora' }] });
    const match = createLocalMatch({ from: saved(state) });
    match.subscribe(() => match.leave());
    const late = vi.fn();
    match.subscribe(late);
    await match.send({ type: 'playToBank', card: 'money-1-1' });
    expect(late).not.toHaveBeenCalled();
  });

  it('goes silent after leave', async () => {
    const { match, updates, saves } = openTable(saved(borasTurn()));
    await vi.advanceTimersByTimeAsync(1000);
    match.leave();
    match.resume();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(await match.send({ type: 'endTurn' })).toEqual({ ok: false, error: 'notPlaying' });
    expect(updates).toHaveLength(0);
    expect(saves).toHaveLength(0);
  });

  it.each([
    ['throws', () => { throw new Error('broken'); }],
    ['picks an illegal move', () => ({ type: 'playToBank' as const, card: 'money-1-1' })],
  ])('falls back to the automatic move when the bot %s', async (_name, broken) => {
    vi.mocked(chooseIntent).mockImplementationOnce(broken);
    const { match } = openTable(saved(borasTurn()));
    await vi.advanceTimersByTimeAsync(1500);
    // The automatic move on one's own turn is to end it.
    expect(match.current().view.turn.playerId).toBe('me');
  });
});

describe('my moves', () => {
  it('reach the screen even when saving fails', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const match = createLocalMatch({
      from: saved(myTurn()),
      onSave: () => {
        throw new Error('storage is full');
      },
    });
    const seen = vi.fn();
    match.subscribe(seen);
    expect(await match.send({ type: 'playToBank', card: 'money-1-1' })).toEqual({ ok: true });
    expect(seen).toHaveBeenCalledTimes(1);
    expect(log).toHaveBeenCalled();
    log.mockRestore();
  });

  it('counts a double tap once', async () => {
    const { match, updates } = openTable(saved(myTurn()));
    const tap = { type: 'playToBank', card: 'money-1-1' } as const;
    const results = await Promise.all([match.send(tap), match.send(tap)]);
    expect(results.map((r) => r.ok)).toEqual([true, false]);
    expect(updates).toHaveLength(1);
    expect(match.current().view).toMatchObject({ hand: ['money-1-2'], turn: { playsLeft: 2 } });
  });
});
