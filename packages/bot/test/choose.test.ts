import { describe, expect, it } from 'vitest';
import { viewFor, type GameState, type Intent } from '@deal-city/engine';
import { groupIdOf, makeState, step, type GroupSpec } from '@deal-city/engine/testing';
import { chooseIntent } from '../src';

const choose = (s: GameState): Intent => chooseIntent(viewFor(s, 'me'), () => 0);

const BROWN: GroupSpec = { color: 'brown', cards: ['prop-brown-1', 'prop-brown-2'] };
const UTILITY: GroupSpec = { color: 'utility', cards: ['prop-utility-1', 'prop-utility-2'] };
const NAVY: GroupSpec = { color: 'darkBlue', cards: ['prop-darkBlue-1', 'prop-darkBlue-2'] };

describe('taking a turn', () => {
  it('plays the property that completes the third set, although a large rent is available', () => {
    const s = makeState({
      players: [
        {
          id: 'me',
          hand: ['rent-any-1', 'act-debtCollector-1', 'prop-darkBlue-2'],
          groups: [BROWN, UTILITY, { color: 'darkBlue', cards: ['prop-darkBlue-1'] }],
        },
        { id: 'a', bank: ['money-10-1', 'money-5-1'] },
      ],
    });
    expect(choose(s)).toEqual({ type: 'playProperty', card: 'prop-darkBlue-2', color: 'darkBlue' });
  });

  it('wins with set theft when it brings the third set', () => {
    const s = makeState({
      players: [{ id: 'me', hand: ['money-10-1', 'act-dealBreaker-1'], groups: [BROWN, UTILITY] }, { id: 'a', groups: [NAVY] }],
    });
    expect(choose(s)).toEqual({ type: 'playDealBreaker', card: 'act-dealBreaker-1', targetGroup: groupIdOf(s, 'a', 0) });
  });

  it('steals from the player with two complete sets, not the one with none', () => {
    const s = makeState({
      players: [
        { id: 'me', hand: ['act-slyDeal-1'], groups: [{ color: 'red', cards: ['prop-red-1'] }] },
        { id: 'a', groups: [{ color: 'red', cards: ['prop-red-2'] }] },
        { id: 'b', groups: [BROWN, UTILITY, { color: 'red', cards: ['prop-red-3'] }] },
      ],
    });
    expect(choose(s)).toEqual({ type: 'playSlyDeal', card: 'act-slyDeal-1', targetCard: 'prop-red-3' });
  });

  it('breaks up the set of a player about to win, though the card is little use to it', () => {
    const s = makeState({
      players: [
        { id: 'me', hand: ['act-slyDeal-1'] },
        { id: 'a', groups: [BROWN, UTILITY, { color: 'red', cards: ['prop-red-1', 'prop-red-2'] }] },
      ],
    });
    expect(choose(s)).toMatchObject({ type: 'playSlyDeal' });
  });

  const rentTable = (hand: string[], bank: string[]) =>
    makeState({
      players: [
        { id: 'me', hand, groups: [{ color: 'green', cards: ['prop-green-1'] }, { color: 'darkBlue', cards: ['prop-darkBlue-1'] }] },
        { id: 'a', bank },
      ],
    });

  it('asks rent for the colour that collects most', () => {
    const s = rentTable(['rent-darkBlue-green-1'], ['money-5-1']);
    expect(choose(s)).toEqual({ type: 'playRent', card: 'rent-darkBlue-green-1', color: 'darkBlue', doubles: [] });
  });

  it('does not ask when nobody can pay', () => {
    expect(choose(rentTable(['rent-darkBlue-green-1'], []))).toEqual({ type: 'endTurn' });
  });

  it('adds the doubling card only when the target can pay the extra', () => {
    const hand = ['rent-darkBlue-green-1', 'act-doubleRent-1'];
    expect(choose(rentTable(hand, ['money-10-1']))).toMatchObject({ type: 'playRent', doubles: ['act-doubleRent-1'] });
    expect(choose(rentTable(hand, ['money-3-1']))).toMatchObject({ type: 'playRent', doubles: [] });
  });

  it('moves a wildcard where it completes a set, and never back and forth', () => {
    let s = makeState({
      players: [
        {
          id: 'me',
          groups: [
            { color: 'pink', cards: ['prop-pink-1', 'wild-pink-orange-1'] },
            { color: 'orange', cards: ['prop-orange-1', 'prop-orange-2'] },
          ],
        },
        { id: 'a' },
      ],
    });
    expect(choose(s)).toMatchObject({ type: 'moveProperty', card: 'wild-pink-orange-1', color: 'orange' });
    let moves = 0;
    for (let i = choose(s); i.type !== 'endTurn'; i = choose(s)) {
      s = step(s, 'me', i);
      expect(++moves).toBeLessThan(10);
    }
  });

  it('ends the turn when nothing helps', () => {
    const s = makeState({ players: [{ id: 'me', hand: ['act-justSayNo-1', 'act-house-1'], bank: ['money-5-1', 'money-1-1'] }, { id: 'a' }] });
    expect(choose(s)).toEqual({ type: 'endTurn' });
  });

  it('decides the same whatever the hidden cards are', () => {
    const table = (hidden: string[], deckTop: string[]) =>
      makeState({
        players: [
          { id: 'me', hand: ['act-slyDeal-1', 'money-3-1', 'prop-red-1'], groups: [BROWN] },
          { id: 'a', hand: hidden, groups: [{ color: 'red', cards: ['prop-red-2'] }] },
        ],
        deckTop,
      });
    expect(choose(table(['act-justSayNo-1', 'act-justSayNo-2'], ['prop-red-3']))).toEqual(
      choose(table(['money-1-1', 'money-1-2'], ['act-dealBreaker-1'])),
    );
  });
});

describe('answering', () => {
  it('cancels set theft but accepts a 2M birthday', () => {
    const s = makeState({
      players: [
        { id: 'a', hand: ['act-dealBreaker-1', 'act-birthday-1'] },
        { id: 'me', hand: ['act-justSayNo-1'], bank: ['money-2-1'], groups: [BROWN] },
      ],
    });
    const theft = step(s, 'a', { type: 'playDealBreaker', card: 'act-dealBreaker-1', targetGroup: groupIdOf(s, 'me', 0) });
    expect(choose(theft)).toMatchObject({ type: 'respondJustSayNo', card: 'act-justSayNo-1' });
    const birthday = step(s, 'a', { type: 'playBirthday', card: 'act-birthday-1' });
    expect(choose(birthday)).toEqual({ type: 'acceptAction' });
  });

  it('cancels even a small demand when paying it would lose the game', () => {
    const s = makeState({
      players: [
        { id: 'a', hand: ['act-birthday-1'], groups: [BROWN, UTILITY, { color: 'red', cards: ['prop-red-1', 'wild-red-yellow-1'] }] },
        { id: 'me', hand: ['act-justSayNo-1'], groups: [{ color: 'red', cards: ['wild-red-yellow-2'] }] },
      ],
    });
    const asked = step(s, 'a', { type: 'playBirthday', card: 'act-birthday-1' });
    expect(choose(asked)).toMatchObject({ type: 'respondJustSayNo' });
  });

  it('lets a swap through when it gains by it', () => {
    const s = makeState({
      players: [
        { id: 'a', hand: ['act-forcedDeal-1'], groups: [{ color: 'brown', cards: ['prop-brown-2'] }] },
        { id: 'me', hand: ['act-justSayNo-1'], groups: [{ color: 'brown', cards: ['prop-brown-1'] }, { color: 'red', cards: ['prop-red-1'] }] },
      ],
    });
    const offered = step(s, 'a', { type: 'playForcedDeal', card: 'act-forcedDeal-1', myCard: 'prop-brown-2', targetCard: 'prop-red-1' });
    expect(choose(offered)).toEqual({ type: 'acceptAction' });
  });

  it('insists on its own set theft when that is cancelled', () => {
    const s = makeState({
      players: [
        { id: 'me', hand: ['act-dealBreaker-1', 'act-justSayNo-1'] },
        { id: 'a', hand: ['act-justSayNo-2'], groups: [NAVY] },
      ],
    });
    const played = step(s, 'me', { type: 'playDealBreaker', card: 'act-dealBreaker-1', targetGroup: groupIdOf(s, 'a', 0) });
    const refused = step(played, 'a', { type: 'respondJustSayNo', card: 'act-justSayNo-2' });
    expect(choose(refused)).toEqual({ type: 'respondJustSayNo', card: 'act-justSayNo-1', targetPlayer: 'a' });
  });

  it('keeps the cancel card when discarding', () => {
    const s = makeState({
      players: [
        {
          id: 'me',
          hand: ['act-justSayNo-1', 'money-1-1', 'money-5-1', 'money-5-2', 'money-4-1', 'money-4-2', 'money-10-1', 'act-dealBreaker-1'],
        },
        { id: 'a' },
      ],
      phase: 'discard',
    });
    expect(choose(s)).toEqual({ type: 'discard', cards: ['money-1-1'] });
  });
});
