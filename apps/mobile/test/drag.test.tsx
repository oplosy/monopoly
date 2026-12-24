// @vitest-environment jsdom
import { act, fireEvent, screen } from '@testing-library/react';
import { legalIntentsForView, viewFor } from '@deal-city/engine';
import { makeState } from '@deal-city/engine/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { scene, type SceneName } from '../src/scenes';
import { phoneDrop } from '../src/table/hand-drag';
import { button, handCard, openScene, settle, sheet, tile } from './dom';
import { saved } from './table';

const drop = (name: SceneName, card: string, zone: string | null) => {
  const view = viewFor(scene(name).state, 'me');
  return phoneDrop(legalIntentsForView(view), card, zone, view);
};

describe('phoneDrop', () => {
  it('sends the only play the zone allows', () => {
    expect(drop('start', 'prop-red-1', 'table')).toEqual({ kind: 'send', intent: { type: 'playProperty', card: 'prop-red-1', color: 'red' } });
    expect(drop('start', 'act-passGo-1', 'table')).toEqual({ kind: 'send', intent: { type: 'playPassGo', card: 'act-passGo-1' } });
    expect(drop('start', 'act-passGo-1', 'bank')).toEqual({ kind: 'send', intent: { type: 'playToBank', card: 'act-passGo-1' } });
  });

  it('asks when the zone allows several', () => {
    expect(drop('start', 'wild-red-yellow-1', 'table')).toMatchObject({ kind: 'choose', options: [{ kind: 'property' }] });
    const steal = drop('steal', 'act-slyDeal-1', 'player:bora');
    if (steal.kind !== 'choose') throw new Error('expected a choice');
    expect(steal.options.flatMap((o) => o.intents)).toHaveLength(3);
  });

  it('does nothing where the card does not belong', () => {
    expect(drop('start', 'money-2-1', 'table')).toEqual({ kind: 'none' });
    expect(drop('start', 'prop-red-1', 'player:bora')).toEqual({ kind: 'none' });
    expect(drop('start', 'prop-red-1', null)).toEqual({ kind: 'none' });
  });
});

describe('dragging', () => {
  let under: Element | null = null;
  const finger = (id: number, x: number, y: number) => ({ pointerId: id, pointerType: 'touch', button: 0, clientX: x, clientY: y });
  const zone = (key: string) => document.querySelector(`[data-drop="${key}"]`)!;
  const ghost = () => document.querySelector('.held-card');

  /** Picks a card up and holds it over a zone. */
  function hold(card: string, over: string | null) {
    document.elementsFromPoint = () => (under ? [under] : []);
    under = null;
    fireEvent.pointerDown(handCard(card), finger(1, 100, 300));
    fireEvent.pointerMove(handCard(card), finger(1, 100, 270));
    under = over ? zone(over) : null;
    fireEvent.pointerMove(handCard(card), finger(1, 100, 200));
  }
  /** Lets go; a browser may also click the card the finger pressed. */
  async function release(card: string) {
    fireEvent.pointerUp(handCard(card) ?? window, finger(1, 100, 200));
    if (handCard(card)) fireEvent.click(handCard(card), { detail: 1 });
    await settle();
  }
  afterEach(() => {
    delete (document as { elementsFromPoint?: unknown }).elementsFromPoint;
  });

  it('plays the card where it is dropped', async () => {
    const { sent } = await openScene('start');
    hold('money-2-1', 'bank');
    expect(ghost()).not.toBeNull();
    expect(zone('bank')).toHaveClass('is-over');
    expect(zone('table')).not.toHaveClass('takes');
    await release('money-2-1');
    expect(sent).toEqual([{ type: 'playToBank', card: 'money-2-1' }]);
    expect(ghost()).toBeNull();
  });

  it('opens the color question for a wildcard', async () => {
    const { sent } = await openScene('start');
    hold('wild-red-yellow-1', 'table');
    await release('wild-red-yellow-1');
    fireEvent.click(button('Yellow'));
    expect(sent).toEqual([{ type: 'playProperty', card: 'wild-red-yellow-1', color: 'yellow' }]);
  });

  it('aims a steal at the player it was dropped on', async () => {
    await openScene('steal');
    hold('act-forcedDeal-1', 'player:bora');
    await release('act-forcedDeal-1');
    fireEvent.click(tile(/Your Brown/));
    await settle();
    expect(tile(/Bora's Red/)).toHaveClass('is-target');
    expect(tile(/Cleo's Orange/)).toHaveClass('is-dim');
  });

  it('takes the card where it is drawn, above the finger', async () => {
    const { sent } = await openScene('start');
    const row = zone('table');
    document.elementsFromPoint = (_x, y) => (y < 250 ? [row] : []);
    const card = handCard('prop-red-1');
    // The finger is still over the hand; the card, 60 px higher, lies on my row.
    fireEvent.pointerDown(card, finger(1, 100, 320));
    fireEvent.pointerMove(card, finger(1, 100, 290));
    expect(row).toHaveClass('is-over');
    fireEvent.pointerUp(card, finger(1, 100, 290));
    await settle();
    expect(sent).toEqual([{ type: 'playProperty', card: 'prop-red-1', color: 'red' }]);
  });

  it('does not play a card that only slipped sideways', async () => {
    const { sent } = await openScene('start');
    const row = zone('table');
    document.elementsFromPoint = (_x, y) => (y < 250 ? [row] : []);
    const card = handCard('prop-red-1');
    fireEvent.pointerDown(card, finger(1, 100, 290));
    fireEvent.pointerMove(card, finger(1, 120, 286));
    fireEvent.pointerUp(card, finger(1, 120, 286));
    await settle();
    expect(sent).toEqual([]);
  });

  it('works again after a group I was reading is gone', async () => {
    const state = makeState({
      players: [
        { id: 'me', hand: ['act-slyDeal-1', 'money-1-1'] },
        { id: 'bora', groups: [{ color: 'brown', cards: ['prop-brown-1'] }] },
      ],
    });
    const { sent, match } = await openScene(saved(state));
    fireEvent.click(tile(/Bora's Brown/));
    await settle();
    await act(async () => void (await match().send({ type: 'playSlyDeal', card: 'act-slyDeal-1', targetCard: 'prop-brown-1' })));
    await settle();
    expect(screen.queryByRole('dialog')).toBeNull();
    hold('money-1-1', 'bank');
    expect(ghost()).not.toBeNull();
    await release('money-1-1');
    expect(sent).toHaveLength(2);
  });

  it('takes a small movement for a tap', async () => {
    const { sent } = await openScene('start');
    const card = handCard('money-2-1');
    fireEvent.pointerDown(card, finger(1, 100, 300));
    fireEvent.pointerMove(card, finger(1, 105, 294));
    fireEvent.pointerUp(card, finger(1, 105, 294));
    expect(ghost()).toBeNull();
    fireEvent.click(card, { detail: 1 });
    await settle();
    expect(sheet()).toHaveAccessibleName(/2M/);
    expect(sent).toEqual([]);
  });

  it('puts the card back when it is dropped nowhere', async () => {
    const { sent } = await openScene('start');
    hold('money-2-1', null);
    await release('money-2-1');
    expect(ghost()).toBeNull();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(sent).toEqual([]);
  });

  it.each([
    ['the system takes the finger', () => fireEvent.pointerCancel(window, finger(1, 100, 200))],
    ['a second finger lands', () => fireEvent.pointerDown(zone('table'), finger(2, 10, 10))],
  ])('puts the card back when %s', async (_, interrupt) => {
    const { sent } = await openScene('start');
    hold('money-2-1', 'bank');
    interrupt();
    expect(ghost()).toBeNull();
    await release('money-2-1');
    expect(sent).toEqual([]);
  });

  it('puts the card back when the table changes', async () => {
    const { sent, match } = await openScene('start');
    hold('money-2-1', 'bank');
    await act(async () => void (await match().send({ type: 'playPassGo', card: 'act-passGo-1' })));
    expect(ghost()).toBeNull();
    await release('money-2-1');
    expect(sent).toHaveLength(1);
  });
});
