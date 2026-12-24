// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from '../src/App';
import { goBack } from '../src/back';
import { createStore } from '../src/store';
import { button, handCard, openScene, settle, sheet, tap } from './dom';

const back = async () => {
  let handled = false;
  await act(async () => void (handled = goBack()));
  await settle();
  return handled;
};
const nothingOpen = () => expect(screen.queryByRole('dialog')).toBeNull();

describe('back at the table', () => {
  it('closes what I opened, then asks about Home, then stays', async () => {
    const { sent } = await openScene('start');
    await tap(handCard('money-2-1'));
    expect(await back()).toBe(true);
    nothingOpen();
    await back();
    expect(sheet()).toHaveTextContent('Go to Home?');
    await back();
    nothingOpen();
    expect(sent).toEqual([]);
  });

  it('drops an aim, and a card I hold', async () => {
    const { sent } = await openScene('steal');
    await tap(handCard('act-slyDeal-1'));
    await tap(button(/pick a property/));
    expect(document.querySelector('.aim')).not.toBeNull();
    await back();
    expect(document.querySelector('.aim')).toBeNull();
    const finger = (y: number) => ({ pointerId: 1, button: 0, clientX: 100, clientY: y });
    document.elementsFromPoint = () => [];
    fireEvent.pointerDown(handCard('wild-red-yellow-1'), finger(300));
    fireEvent.pointerMove(handCard('wild-red-yellow-1'), finger(200));
    expect(document.querySelector('.held-card')).not.toBeNull();
    await back();
    expect(document.querySelector('.held-card')).toBeNull();
    fireEvent.pointerUp(handCard('wild-red-yellow-1'), finger(200));
    nothingOpen();
    expect(sent).toEqual([]);
  });

  it.each(['attacked', 'pay'] as const)('leaves the question standing when I stay (%s)', async (name) => {
    const { sent } = await openScene(name);
    const asked = sheet().getAttribute('aria-label');
    await back();
    expect(screen.getAllByRole('dialog')).toHaveLength(2);
    await tap(screen.getByRole('button', { name: 'Keep playing' }));
    expect(sheet()).toHaveAttribute('aria-label', asked);
    await back();
    await tap(screen.getByRole('button', { name: 'Home' }));
    expect(screen.getByRole('button', { name: 'Play' })).toBeInTheDocument();
    expect(sent).toEqual([]);
  });

  it('goes Home from a finished game without asking', async () => {
    await openScene('won');
    await back();
    expect(screen.getByRole('button', { name: 'Play' })).toBeInTheDocument();
  });
});

it('returns from a page to Home, where it has nothing left to do', async () => {
  render(<App store={createStore({ get: async () => null, set: async () => undefined, remove: async () => undefined })} />);
  await settle();
  await tap(screen.getByRole('button', { name: 'Settings' }));
  expect(await back()).toBe(true);
  expect(screen.getByRole('button', { name: 'Play' })).toBeInTheDocument();
  expect(await back()).toBe(false);
});
