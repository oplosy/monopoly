import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { waitingOn, type GameState } from '@deal-city/engine';
import { groupIdOf, makeState, step } from '@deal-city/engine/testing';
import { parseSave, serializeSave } from '../src/match/save';
import { openTable, playOut, saved } from './table';

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

const NO = 'act-justSayNo-1';
const THEFT = 'act-dealBreaker-1';
const SET = { color: 'brown', cards: ['prop-brown-1', 'prop-brown-2'] } as const;
const set = () => ({ color: SET.color, cards: [...SET.cards] });

function theftOnMe(): GameState {
  const s = makeState({ players: [{ id: 'me', hand: [NO], groups: [set()] }, { id: 'bora', hand: [THEFT] }], turn: 'bora' });
  return step(s, 'bora', { type: 'playDealBreaker', card: THEFT, targetGroup: groupIdOf(s, 'me', 0) });
}

function myTheftRefused(): GameState {
  const s = makeState({ players: [{ id: 'me', hand: [THEFT, NO] }, { id: 'bora', hand: ['act-justSayNo-2'], groups: [set()] }] });
  const played = step(s, 'me', { type: 'playDealBreaker', card: THEFT, targetGroup: groupIdOf(s, 'bora', 0) });
  return step(played, 'bora', { type: 'respondJustSayNo', card: 'act-justSayNo-2' });
}

function birthdayBill(): GameState {
  const s = makeState({
    players: [{ id: 'me', bank: ['money-2-1'] }, { id: 'bora', hand: ['act-birthday-1'] }, { id: 'cleo', bank: ['money-2-2'] }],
    turn: 'bora',
  });
  return step(s, 'bora', { type: 'playBirthday', card: 'act-birthday-1' });
}

function tooManyCards(): GameState {
  const hand = [1, 2, 3, 4, 5, 6].map((n) => `money-1-${n}`).concat('money-2-1', 'money-2-2');
  return step(makeState({ players: [{ id: 'me', hand }, { id: 'bora' }] }), 'me', { type: 'endTurn' });
}

const played = () => makeState({ players: [{ id: 'me', hand: ['act-passGo-1', 'money-1-1'] }, { id: 'bora', hand: ['money-1-2'], groups: [set()] }] });
const botsTurn = () => makeState({ players: [{ id: 'me' }, { id: 'bora', hand: ['prop-red-1'] }], turn: 'bora' });

function reload(state: GameState) {
  const result = parseSave(serializeSave(saved(state)));
  if (!result.ok) throw new Error(`the save was refused: ${result.reason}`);
  return result.save;
}

describe('saving a match', () => {
  it.each([
    ['on my turn', played, 'play', undefined],
    ['when I must answer', theftOnMe, 'awaitingResponses', 'respond'],
    ['when my action was cancelled', myTheftRefused, 'awaitingResponses', 'counter'],
    ['when I must pay', birthdayBill, 'awaitingResponses', 'pay'],
    ['when I must discard', tooManyCards, 'discard', undefined],
    ["on a bot's turn", botsTurn, 'play', undefined],
  ])('continues %s and plays to the end', async (_name, build, phase, stage) => {
    const state = build();
    expect(state.turn.phase).toBe(phase);
    expect(state.pending?.targets[0]?.stage).toBe(stage);
    const save = reload(state);
    expect(save).toEqual(saved(state));
    expect(await playOut(openTable(save), 3)).toBeTruthy();
  });

  it('gives the same draws after loading', () => {
    const state = makeState({ players: [{ id: 'me', hand: ['act-passGo-1'] }, { id: 'bora' }], restTo: 'discard' });
    const pass = { type: 'playPassGo', card: 'act-passGo-1' } as const;
    // The deck is empty, so the draw also reshuffles with the saved random state.
    expect(step(reload(state).state, 'me', pass)).toEqual(step(state, 'me', pass));
  });
});

describe('a save that cannot be used', () => {
  const broken = (change: (save: ReturnType<typeof saved>) => void): string => {
    const copy = JSON.parse(JSON.stringify(saved(played()))) as ReturnType<typeof saved>;
    change(copy);
    return JSON.stringify(copy);
  };

  it.each<[string, () => string]>([
    ['cut short', () => JSON.stringify(saved(played())).slice(0, 400)],
    ['empty', () => ''],
    ['null', () => 'null'],
    ['an empty object', () => '{}'],
    ['missing a card', () => broken((s) => void s.state.deck.pop())],
    ['holding a card twice', () => broken((s) => void (s.state.deck[0] = s.state.deck[1]!))],
    ['holding an unknown card', () => broken((s) => void (s.state.deck[0] = 'money-99-1'))],
    ['in an unknown phase', () => broken((s) => void (s.state.turn.phase = 'later' as never))],
    ['waiting for answers to nothing', () => broken((s) => void (s.state.turn.phase = 'awaitingResponses'))],
    ['naming a player who is not there', () => broken((s) => void (s.state.turn.playerId = 'zed'))],
    ['without a human', () => broken((s) => s.seats.forEach((x) => (x.bot = true)))],
    ['with seats that do not match', () => broken((s) => void s.seats.reverse())],
    ['with a card in the wrong colour', () => broken((s) => void (s.state.players[1]!.groups[0]!.color = 'red'))],
    ['with a damaged random state', () => broken((s) => void (s.state.rngState.key = [1, 2]))],
    ['with a reused group id', () => broken((s) => void (s.state.nextGroupId = 1))],
    ['with an action against its own player', () => broken((s) => void Object.assign(s, saved({ ...birthdayBill(), pending: { ...birthdayBill().pending!, targets: [{ playerId: 'bora', stage: 'pay', jsnCount: 0 }] } })))],
    ...(
      [
        ['with an action that has no card', { cardIds: [] }],
        ['with an action on an unknown card', { targetCard: 'nope' }],
        ['with an action on an unknown set', { targetGroup: 'nope' }],
      ] as const
    ).map(([name, change]): [string, () => string] => [
      name,
      () => {
        // In the counter stage the plainest move never looks at these, so only a check of their own finds them.
        const bill = birthdayBill();
        const targets = bill.pending!.targets.map((t) => ({ ...t, stage: 'counter' as const, jsnCount: 1 }));
        expect(parseSave(JSON.stringify(saved({ ...bill, pending: { ...bill.pending!, targets } }))).ok).toBe(true);
        return JSON.stringify(saved({ ...bill, pending: { ...bill.pending!, targets, ...change } } as typeof bill));
      },
    ]),
    ['already finished', () => broken((s) => void (s.state.winner = 'me'))],
  ])('refuses one %s', (_name, raw) => {
    expect(parseSave(raw())).toEqual({ ok: false, reason: 'unreadable' });
  });

  it('says when it comes from a newer version', () => {
    expect(parseSave(JSON.stringify({ format: 2, anything: 'else' }))).toEqual({ ok: false, reason: 'newer' });
  });

  it('starts from a sound save, so each refusal above is for its own reason', () => {
    expect(parseSave(broken(() => undefined)).ok).toBe(true);
    expect(waitingOn(played())).toEqual(['me']);
  });
});
