import { describe, expect, it } from 'vitest';
import { applyIntent, createGame, rngFromSeed, viewFor, waitingOn } from '@deal-city/engine';
import { randomIntent } from '@deal-city/engine/testing';
import { chooseIntent } from '../src';

const GAMES = 400;
const CAP = 3000;

/** The bot's share of wins against random players; its seat changes with the seed. */
function winRate(seats: string[]): number {
  let wins = 0;
  for (let seed = 1; seed <= GAMES; seed++) {
    const bot = seats[seed % seats.length]!;
    let state = createGame(seats, seed).state;
    let rng = rngFromSeed(seed * 7919);
    for (let i = 0; !state.winner && i < CAP; i++) {
      const id = waitingOn(state)[0]!;
      let intent;
      if (id === bot) intent = chooseIntent(viewFor(state, id), () => 0);
      else [intent, rng] = randomIntent(state, id, rng);
      const result = applyIntent(state, id, intent);
      if (!result.ok) throw new Error(`seed ${seed}: ${id} ${JSON.stringify(intent)} was refused: ${result.error}`);
      state = result.state;
    }
    if (!state.winner) throw new Error(`seed ${seed}: no winner after ${CAP} moves`);
    if (state.winner === bot) wins++;
  }
  return wins / GAMES;
}

describe('the bot against random players', () => {
  it('wins at least 80% of two-player games', () => {
    const rate = winRate(['a', 'b']);
    console.log(`two players: ${(rate * 100).toFixed(1)}%`);
    expect(rate).toBeGreaterThanOrEqual(0.8);
  }, 120_000);

  it('wins at least 60% of three-player games', () => {
    const rate = winRate(['a', 'b', 'c']);
    console.log(`three players: ${(rate * 100).toFixed(1)}%`);
    expect(rate).toBeGreaterThanOrEqual(0.6);
  }, 120_000);
});
