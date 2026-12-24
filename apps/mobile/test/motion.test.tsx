// @vitest-environment jsdom
import { act, fireEvent, screen } from '@testing-library/react';
import { makeState } from '@deal-city/engine/testing';
import { createStage, type Stage } from '@deal-city/table-ui/motion';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createIdleGate } from '../src/table/idle-gate';
import { button, handCard, openScene, tap, tile } from './dom';
import { saved } from './table';

// jsdom has no canvas to draw it on.
vi.mock('../../../packages/table-ui/src/motion/confetti', () => ({ celebrate: vi.fn() }));

/** Where each place is drawn: jsdom has no layout. The first match wins. */
const PLACES: [selector: string, x: number][] = [
  ['.held-card', 50],
  ['.hand', 100],
  ['.opponent .tiles', 200],
  ['.opponent .chip', 300],
  ['.mine', 400],
  ['.bank', 500],
  ['.piles .pile:first-child', 600],
  ['.piles .pile', 700],
];
const W = 100;

/** The first frame's and last frame's x of every flight so far. */
let flights: { from: number; to: number }[] = [];
const xOf = (frame: Keyframe) => Number(/translate\(([-\d.]+)px/.exec(String(frame.transform))![1]);

beforeEach(() => {
  flights = [];
  HTMLElement.prototype.animate = function (this: HTMLElement, frames: Keyframe[]) {
    if (this.classList.contains('flight')) flights.push({ from: xOf(frames[0]!), to: xOf(frames.at(-1)!) });
    return { cancel: () => undefined } as Animation;
  } as unknown as typeof HTMLElement.prototype.animate;
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    const x = PLACES.find(([selector]) => this.closest(selector))?.[1] ?? 0;
    return { left: x, top: 0, width: W, height: 140, right: x + W, bottom: 140 } as DOMRect;
  });
});
afterEach(() => {
  delete (HTMLElement.prototype as { animate?: unknown }).animate;
});

const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

describe('while cards fly', () => {
  it('a bot waits for its last move to land, and then thinks', async () => {
    const { match, view } = await openScene('start');
    // Bora draws as the turn ends.
    await act(async () => void (await match().send({ type: 'endTurn' })));
    const version = view().version;
    expect(document.querySelectorAll('.flight').length).toBeGreaterThan(0);
    // A bot thinks for 1500 ms here. The cards were in the air for part of that.
    await pass(1550);
    expect(document.querySelectorAll('.flight')).toHaveLength(0);
    expect(view().version).toBe(version);
    await pass(1600);
    expect(view().version).toBeGreaterThan(version);
  });

  it('my taps send nothing', async () => {
    const { sent } = await openScene('start');
    await tap(handCard('act-passGo-1'));
    await tap(button(/Payday/));
    await tap(handCard('money-2-1'));
    await tap(button(/Bank it/));
    await tap(document.querySelector('.end-turn')!);
    expect(sent).toHaveLength(1);
    await pass(2000);
    await tap(button(/Bank it/));
    expect(sent).toHaveLength(2);
  });

  it('a question to me waits, then stays', async () => {
    const state = makeState({
      players: [{ id: 'me', bank: ['money-5-1'], hand: ['money-1-1'] }, { id: 'bora', hand: ['act-debtCollector-1'] }],
      turn: 'bora',
    });
    const { view } = await openScene(saved(state));
    while (!view().pending) await pass(100);
    expect(screen.queryByRole('dialog')).toBeNull();
    await pass(2000);
    expect(screen.getByRole('dialog')).toHaveAccessibleName('You owe Bora 5M');
  });

  it('the winner is shown after the last card lands', async () => {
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
    const { match } = await openScene(saved(state));
    await act(async () => void (await match().send({ type: 'playProperty', card: 'prop-brown-2', color: 'brown' })));
    expect(screen.queryByRole('dialog')).toBeNull();
    await pass(3000);
    expect(screen.getByRole('dialog')).toHaveTextContent('You win!');
  });
});

describe('where cards fly', () => {
  it('drawn cards come from the deck to my hand', async () => {
    const { match } = await openScene('start');
    await act(async () => void (await match().send({ type: 'playPassGo', card: 'act-passGo-1' })));
    expect(flights).toEqual([{ from: 100, to: 700 }, { from: 600, to: 100 }, { from: 600, to: 100 }]);
  });

  it('a stolen card comes from its tile, even from under another', async () => {
    const { match } = await openScene('steal');
    await act(async () => void (await match().send({ type: 'playSlyDeal', card: 'act-slyDeal-1', targetCard: 'prop-red-2' })));
    // Bora may still have to answer.
    await pass(5000);
    expect(flights).toContainEqual({ from: 200, to: 400 });
  });

  it('a payment leaves my bank, not the place the card was played from', async () => {
    const state = makeState({
      players: [{ id: 'me', hand: ['money-5-1'] }, { id: 'bora', hand: ['act-debtCollector-1'] }],
    });
    const { match, view } = await openScene(saved(state));
    await act(async () => void (await match().send({ type: 'playToBank', card: 'money-5-1' })));
    await pass(2000);
    await act(async () => void (await match().send({ type: 'endTurn' })));
    for (let i = 0; i < 200 && !view().pending; i++) await pass(100);
    await pass(2000);
    flights = [];
    await tap(button(/^Pay/));
    expect(flights).toEqual([{ from: 500, to: 300 }]);
  });

  it('a dropped card starts where I let it go', async () => {
    const { sent } = await openScene('start');
    document.elementsFromPoint = () => [document.querySelector('.bank')!];
    const at = (y: number) => ({ pointerId: 1, button: 0, clientX: 100, clientY: y });
    fireEvent.pointerDown(handCard('money-2-1'), at(300));
    fireEvent.pointerMove(handCard('money-2-1'), at(200));
    fireEvent.pointerUp(handCard('money-2-1'), at(200));
    await pass(0);
    delete (document as { elementsFromPoint?: unknown }).elementsFromPoint;
    expect(sent).toHaveLength(1);
    expect(flights).toEqual([{ from: 50, to: 500 }]);
  });

  it('a group shows only the cards that have landed', async () => {
    const { match } = await openScene('steal');
    await act(async () => void (await match().send({ type: 'playProperty', card: 'wild-red-yellow-1', color: 'red' })));
    expect(screen.queryByRole('button', { name: /Your Red/ })).toBeNull();
    await pass(2000);
    expect(tile(/Your Red/)).toBeVisible();
  });
});

describe('the menu', () => {
  it('switches animations and sound off', async () => {
    const { sent } = await openScene('start');
    await tap(tile(/^Menu/));
    await tap(screen.getByRole('switch', { name: 'Animations' }));
    await tap(screen.getByRole('switch', { name: 'Sound' }));
    expect(screen.getByRole('switch', { name: 'Animations' })).not.toBeChecked();
    expect(screen.getByRole('switch', { name: 'Sound' })).not.toBeChecked();
    await tap(button('Keep playing'));
    await tap(handCard('act-passGo-1'));
    await tap(button(/Payday/));
    expect(flights).toEqual([]);
    await tap(handCard('money-2-1'));
    await tap(button(/Bank it/));
    expect(sent).toHaveLength(2);
    // Back to the defaults for other tests.
    await tap(tile(/^Menu/));
    await tap(screen.getByRole('switch', { name: 'Animations' }));
    await tap(screen.getByRole('switch', { name: 'Sound' }));
  });
});

describe('createIdleGate', () => {
  const busyStage = () => {
    let busy = true;
    const heard = new Set<() => void>();
    const stage = {
      getState: () => ({ busy }),
      subscribe: (f: () => void) => (heard.add(f), () => heard.delete(f)),
    } as unknown as Stage;
    return { stage, finish: () => ((busy = false), heard.forEach((f) => f())) };
  };
  const settled = async (p: Promise<void>) => {
    let done = false;
    void p.then(() => (done = true));
    await vi.advanceTimersByTimeAsync(0);
    return () => done;
  };

  it('never waits without a stage, or with an idle one', async () => {
    const gate = createIdleGate();
    expect((await settled(gate.whenIdle()))()).toBe(true);
    gate.attach(createStage({ poses: { snapshot: () => new Map(), measure: () => null }, mode: () => 'fly', settle: () => undefined }, null));
    expect((await settled(gate.whenIdle()))()).toBe(true);
  });

  it('waits until the scenes end, or the table goes away', async () => {
    for (const how of ['finish', 'detach'] as const) {
      const gate = createIdleGate();
      const { stage, finish } = busyStage();
      const detach = gate.attach(stage);
      const done = await settled(gate.whenIdle());
      expect(done()).toBe(false);
      if (how === 'finish') finish();
      else detach();
      await vi.advanceTimersByTimeAsync(0);
      expect(done()).toBe(true);
    }
  });
});
