/** Ready-made tables for the scenes build: browser checks and looking at the layout. Never in a release. */
import { makeState, step } from '@deal-city/engine/testing';
import type { GameState } from '@deal-city/engine';
import type { MatchSeat, SavedMatch } from './match/types';

export const SCENE_SEATS: MatchSeat[] = [
  { playerId: 'me', name: 'You', avatar: 0, bot: false },
  { playerId: 'bora', name: 'Bora', avatar: 1, bot: true },
  { playerId: 'cleo', name: 'Cleo', avatar: 2, bot: true },
];

const BORA = [
  { color: 'red' as const, cards: ['prop-red-2', 'wild-red-yellow-2'] },
  { color: 'green' as const, cards: ['prop-green-2'] },
];
const CLEO = [{ color: 'orange' as const, cards: ['prop-orange-1', 'prop-orange-2', 'prop-orange-3'] }];
const MINE = [
  { color: 'brown' as const, cards: ['prop-brown-1'] },
  { color: 'pink' as const, cards: ['prop-pink-1', 'wild-pink-orange-1'] },
];

const FULL_HAND = [
  'act-dealBreaker-1', 'act-slyDeal-1', 'act-justSayNo-1', 'rent-any-1', 'rent-red-yellow-1', 'act-doubleRent-1',
  'act-passGo-1', 'wild-any-1', 'wild-pink-orange-2', 'prop-red-3', 'act-birthday-1', 'money-10-1',
];
/** All sets begun, all banks filled. */
const crowded = (hand: string[]) =>
  makeState({
    players: [
      {
        id: 'me',
        hand,
        bank: ['money-5-1', 'money-4-1', 'money-3-1', 'money-2-1', 'money-1-1', 'money-1-2'],
        groups: [
          { color: 'brown', cards: ['prop-brown-1', 'prop-brown-2'], house: 'act-house-1', hotel: 'act-hotel-1' },
          { color: 'lightBlue', cards: ['prop-lightBlue-1'] },
          { color: 'red', cards: ['prop-red-1', 'wild-red-yellow-1'] },
          { color: 'yellow', cards: ['prop-yellow-1'] },
          { color: 'green', cards: ['prop-green-1'] },
          { color: 'railroad', cards: ['prop-railroad-1', 'prop-railroad-2'] },
          { color: 'utility', cards: ['prop-utility-1'] },
        ],
      },
      {
        id: 'bora',
        hand: ['money-1-3', 'money-1-4', 'money-1-5', 'money-1-6', 'money-2-2'],
        bank: ['money-5-2', 'money-4-2', 'money-3-2'],
        groups: [
          { color: 'pink', cards: ['prop-pink-1', 'wild-pink-orange-1'] },
          { color: 'orange', cards: ['prop-orange-1', 'prop-orange-2', 'prop-orange-3'] },
          { color: 'red', cards: ['prop-red-2'] },
          { color: 'green', cards: ['prop-green-2'] },
          { color: 'darkBlue', cards: ['prop-darkBlue-1'] },
          { color: 'railroad', cards: ['prop-railroad-3'] },
        ],
      },
      {
        id: 'cleo',
        hand: ['money-2-3', 'money-2-4', 'money-2-5'],
        bank: ['money-4-3'],
        groups: [
          { color: 'lightBlue', cards: ['prop-lightBlue-2', 'prop-lightBlue-3'] },
          { color: 'pink', cards: ['prop-pink-2'] },
          { color: 'yellow', cards: ['prop-yellow-2', 'prop-yellow-3'] },
          { color: 'darkBlue', cards: ['prop-darkBlue-2'] },
          { color: 'railroad', cards: ['prop-railroad-4'] },
          { color: 'utility', cards: ['prop-utility-2'] },
        ],
      },
    ],
    discard: ['rent-any-2'],
  });

const SCENES = {
  start: () =>
    makeState({
      players: [
        { id: 'me', hand: ['prop-red-1', 'wild-red-yellow-1', 'money-2-1', 'act-passGo-1', 'act-birthday-1', 'rent-red-yellow-1', 'money-1-1'] },
        { id: 'bora', hand: ['money-1-2', 'money-1-3', 'money-1-4', 'money-1-5', 'money-1-6'] },
      ],
    }),
  /** More cards than a turn can start with: the layout must hold them. */
  crowded: () => crowded(FULL_HAND),
  /** The store pictures' table: seven cards kept, two drawn. */
  busy: () => crowded(FULL_HAND.filter((id) => !['rent-red-yellow-1', 'wild-any-1', 'act-birthday-1'].includes(id))),
  attacked: () => step(debt(['act-justSayNo-1', 'money-1-1']), 'bora', { type: 'playDebtCollector', card: 'act-debtCollector-1', target: 'me' }),
  // Without a cancel card there is nothing to answer: I owe at once.
  pay: () => step(debt(['money-1-1']), 'bora', { type: 'playDebtCollector', card: 'act-debtCollector-1', target: 'me' }),
  bigPay: () =>
    step(
      makeState({
        players: [
          { id: 'me', bank: ['money-1-1', 'money-1-2', 'money-1-3', 'money-1-4', 'money-1-5'], groups: MINE },
          { id: 'bora', hand: ['act-debtCollector-1', 'money-3-1'], groups: BORA },
        ],
        turn: 'bora',
      }),
      'bora',
      { type: 'playDebtCollector', card: 'act-debtCollector-1', target: 'me' },
    ),
  countered: () => {
    const s = makeState({
      players: [
        { id: 'me', hand: ['act-debtCollector-1', 'act-justSayNo-1'], groups: MINE },
        { id: 'bora', hand: ['act-justSayNo-2', 'money-1-2'], bank: ['money-5-1'], groups: BORA },
      ],
    });
    return step(step(s, 'me', { type: 'playDebtCollector', card: 'act-debtCollector-1', target: 'bora' }), 'bora', { type: 'respondJustSayNo', card: 'act-justSayNo-2' });
  },
  rent: () =>
    makeState({
      players: [
        { id: 'me', hand: ['rent-any-1', 'act-doubleRent-1', 'money-1-1'], groups: MINE },
        { id: 'bora', bank: ['money-5-1'], hand: ['money-1-2'], groups: BORA },
        { id: 'cleo', bank: ['money-4-1'], hand: ['money-1-3'], groups: CLEO },
      ],
    }),
  steal: () =>
    makeState({
      players: [
        { id: 'me', hand: ['act-slyDeal-1', 'act-forcedDeal-1', 'act-dealBreaker-1', 'wild-red-yellow-1'], groups: MINE },
        { id: 'bora', bank: ['money-5-1'], hand: ['money-1-2'], groups: BORA },
        { id: 'cleo', bank: ['money-4-1'], hand: ['money-1-3'], groups: CLEO },
      ],
    }),
  discard: () =>
    makeState({
      players: [
        { id: 'me', hand: ['money-1-1', 'money-1-2', 'money-1-3', 'money-2-1', 'prop-red-1', 'act-passGo-1', 'act-passGo-2', 'act-slyDeal-1', 'rent-any-1'], groups: MINE },
        { id: 'bora', hand: ['money-3-1'], groups: BORA },
      ],
      phase: 'discard',
      playsLeft: 0,
    }),
  won: () =>
    step(
      makeState({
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
          { id: 'bora', hand: ['money-3-1'], groups: BORA },
        ],
      }),
      'me',
      { type: 'playProperty', card: 'prop-brown-2', color: 'brown' },
    ),
} satisfies Record<string, () => GameState>;

function debt(hand: string[]): GameState {
  return makeState({
    players: [
      { id: 'me', hand, bank: ['money-2-1', 'money-1-2', 'money-4-1'], groups: MINE },
      { id: 'bora', hand: ['act-debtCollector-1', 'money-3-1'], groups: BORA },
    ],
    turn: 'bora',
  });
}

export type SceneName = keyof typeof SCENES;
export const isScene = (name: string | null): name is SceneName => name !== null && name in SCENES;

export function scene(name: SceneName): SavedMatch {
  const state = SCENES[name]();
  return { format: 1, seats: SCENE_SEATS.filter((s) => state.players.some((p) => p.id === s.playerId)), state };
}
