// @vitest-environment jsdom
import { act, fireEvent, screen, within } from '@testing-library/react';
import { makeState } from '@deal-city/engine/testing';
import { describe, expect, it, vi } from 'vitest';
import { button, handCard, openScene, settle, sheet, tap, tile } from './dom';
import { saved } from './table';

describe('playing a card', () => {
  it('opens large with its plays, and closes without a move', async () => {
    const { sent } = await openScene('start');
    await tap(handCard('act-passGo-1'));
    expect(within(sheet()).getByRole('img', { name: /Payday/ })).toBeVisible();
    expect(button(/Payday: draw 2/)).toBeVisible();
    expect(button(/Bank it/)).toBeVisible();
    await tap(document.querySelector('.sheet-backdrop')!);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(sent).toEqual([]);
  });

  it('asks a wildcard for its color', async () => {
    const { sent } = await openScene('start');
    await tap(handCard('wild-red-yellow-1'));
    await tap(button('Play as a property'));
    await tap(button('Yellow'));
    expect(sent).toEqual([{ type: 'playProperty', card: 'wild-red-yellow-1', color: 'yellow' }]);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('asks rent for its color, player and doubling, and shows the total', async () => {
    const { sent } = await openScene('rent');
    await tap(handCard('rent-any-1'));
    await tap(button('Charge rent'));
    await tap(button(/^Pink/));
    await tap(button('Cleo'));
    await tap(button('×2'));
    await tap(button('Charge 4M'));
    expect(sent).toEqual([{ type: 'playRent', card: 'rent-any-1', color: 'pink', target: 'cleo', doubles: ['act-doubleRent-1'] }]);
  });

  it('sends one move for two taps in the same instant', async () => {
    const { sent } = await openScene('start');
    await tap(handCard('act-passGo-1'));
    const play = button(/Payday/);
    act(() => {
      play.click();
      play.click();
    });
    expect(sent).toHaveLength(1);
  });

  it('ignores a tap that lands as a sheet appears', async () => {
    const { sent } = await openScene('start');
    fireEvent.click(handCard('act-passGo-1'));
    fireEvent.click(button(/Payday/));
    expect(sent).toEqual([]);
    expect(sheet()).toBeVisible();
  });

  it('says why a card cannot be played', async () => {
    const { match } = await openScene('start');
    await act(async () => void (await match().send({ type: 'endTurn' })));
    await tap(handCard('money-2-1'));
    expect(sheet()).toHaveTextContent("It's not your turn.");
  });
});

describe('aiming', () => {
  it('lights only what a steal can take, and asks which card of a group', async () => {
    const { sent } = await openScene('steal');
    await tap(handCard('act-slyDeal-1'));
    await tap(button(/pick a property/));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(tile(/Bora's Red/)).toHaveClass('is-target');
    expect(tile(/Cleo's Orange/)).toHaveClass('is-dim');
    await tap(tile(/Bora's Red/));
    await tap(button(/wildcard/));
    expect(sent).toEqual([{ type: 'playSlyDeal', card: 'act-slyDeal-1', targetCard: 'wild-red-yellow-2' }]);
  });

  it('takes the only card of a group at once', async () => {
    const { sent } = await openScene('steal');
    await tap(handCard('act-slyDeal-1'));
    await tap(button(/pick a property/));
    await tap(tile(/Bora's Green/));
    expect(sent).toEqual([{ type: 'playSlyDeal', card: 'act-slyDeal-1', targetCard: 'prop-green-2' }]);
  });

  it('asks a swap for my card, then theirs', async () => {
    const { sent } = await openScene('steal');
    await tap(handCard('act-forcedDeal-1'));
    await tap(button(/pick two/));
    await tap(tile(/Your Brown/));
    expect(tile(/Your Pink/)).toHaveClass('is-dim');
    await tap(tile(/Bora's Green/));
    expect(sent).toEqual([{ type: 'playForcedDeal', card: 'act-forcedDeal-1', myCard: 'prop-brown-1', targetCard: 'prop-green-2' }]);
  });

  it('can be cancelled', async () => {
    const { sent } = await openScene('steal');
    await tap(handCard('act-dealBreaker-1'));
    await tap(button(/pick a complete set/));
    expect(tile(/Cleo's Orange/)).toHaveClass('is-target');
    await tap(screen.getByRole('button', { name: 'Cancel' }));
    expect(tile(/Cleo's Orange/)).not.toHaveClass('is-target');
    expect(sent).toEqual([]);
  });
});

describe('answering', () => {
  it('shows an attack until I answer it', async () => {
    const { sent } = await openScene('attacked');
    expect(sheet()).toHaveTextContent('Bora wants 5M');
    await tap(document.querySelector('.sheet-backdrop')!);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(sheet()).toBeVisible();
    await tap(button(/Just Say No/));
    expect(sent).toEqual([{ type: 'respondJustSayNo', card: 'act-justSayNo-1' }]);
  });

  it('lets me answer a cancelled action', async () => {
    const { sent } = await openScene('countered');
    expect(sheet()).toHaveTextContent('Bora said Just Say No');
    await tap(button('Let it go'));
    expect(sent).toMatchObject([{ type: 'acceptAction', targetPlayer: 'bora' }]);
  });

  it('pays with the cards already picked, and refuses too little', async () => {
    const { sent } = await openScene('pay');
    const pay = () => button(/^Pay/);
    expect(pay()).toBeEnabled();
    for (const card of within(sheet()).getAllByRole('button', { pressed: true })) await tap(card);
    expect(pay()).toBeDisabled();
    await tap(button(/4M/));
    await tap(button(/2M money/i));
    expect(sheet()).toHaveTextContent('1M too much');
    await tap(pay());
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ type: 'pay' });
  });
});

describe('ending a turn', () => {
  it('asks first while I can still play', async () => {
    const { sent } = await openScene('start');
    await tap(screen.getByRole('button', { name: 'End turn' }));
    expect(sent).toEqual([]);
    await tap(button('End turn'));
    expect(sent).toEqual([{ type: 'endTurn' }]);
  });

  it('says how many cards I really can play', async () => {
    await openScene(saved(makeState({ players: [{ id: 'me', hand: ['money-1-1', 'act-justSayNo-1'] }, { id: 'bora' }] })));
    await tap(screen.getByRole('button', { name: 'End turn' }));
    expect(sheet()).toHaveTextContent('You can still play 2 cards');
  });

  it('ends at once with no plays left', async () => {
    const { sent } = await openScene(saved(makeState({ players: [{ id: 'me', hand: ['money-1-1'] }, { id: 'bora' }], playsLeft: 0 })));
    await tap(screen.getByRole('button', { name: 'End turn' }));
    expect(sent).toEqual([{ type: 'endTurn' }]);
  });

  it('discards exactly what is over the limit', async () => {
    const { sent } = await openScene('discard');
    const done = () => screen.getByRole('button', { name: /^Discard/ });
    expect(done()).toBeDisabled();
    for (const id of ['money-1-1', 'money-1-2', 'money-1-3']) await tap(handCard(id));
    expect(handCard('money-1-3')).toHaveAttribute('aria-pressed', 'false');
    await tap(done());
    expect(sent).toEqual([{ type: 'discard', cards: ['money-1-1', 'money-1-2'] }]);
  });
});

describe('the table', () => {
  it('flips a wildcard for free from its group', async () => {
    const { sent, view } = await openScene('steal');
    await tap(tile(/Your Pink/));
    await tap(button(/Flip to Orange/));
    expect(sent).toEqual([{ type: 'moveProperty', card: 'wild-pink-orange-1', toGroup: 'new', color: 'orange' }]);
    expect(view().turn.playsLeft).toBe(3);
  });

  it('shows everything an opponent owns', async () => {
    await openScene('steal');
    await tap(tile(/^Bora:/));
    expect(within(sheet()).getAllByRole('img')).toHaveLength(4);
  });

  it('drops a half-made play when the table changes', async () => {
    const { sent, match } = await openScene('steal');
    await tap(handCard('act-slyDeal-1'));
    await tap(button(/pick a property/));
    await act(async () => void (await match().send({ type: 'playProperty', card: 'wild-red-yellow-1', color: 'red' })));
    expect(document.querySelector('.is-target')).toBeNull();
    expect(sent).toHaveLength(1);
  });

  it('stops the bots while the app is hidden', async () => {
    const { match, view } = await openScene('start');
    await act(async () => void (await match().send({ type: 'endTurn' })));
    const version = view().version;
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    fireEvent(document, new Event('visibilitychange'));
    await act(() => vi.advanceTimersByTimeAsync(10_000));
    expect(view().version).toBe(version);
    hidden.mockReturnValue(false);
    fireEvent(document, new Event('visibilitychange'));
    await act(() => vi.advanceTimersByTimeAsync(2000));
    expect(view().version).toBeGreaterThan(version);
  });

  it('shows the winner and starts again', async () => {
    const { view } = await openScene('won');
    expect(sheet()).toHaveTextContent('You win!');
    expect(within(sheet()).getAllByRole('img')).toHaveLength(6);
    await tap(button('Play again'));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(view().winner).toBeNull();
  });

  it('starts a game against two bots from the menu', async () => {
    const { view } = await openScene('start');
    await tap(tile(/^Menu/));
    const before = view().version;
    await tap(button(/2 opponents/));
    // A slip must not cost me the game I am in.
    expect(view().version).toBe(before);
    expect(view().players).toHaveLength(2);
    await tap(button('Start a new game'));
    await settle();
    expect(view().players).toHaveLength(3);
  });
});
