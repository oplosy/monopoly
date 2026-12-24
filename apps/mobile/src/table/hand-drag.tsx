import type { GameView, Intent } from '@deal-city/engine';
import { CardFace } from '@deal-city/table-ui/cards';
import { playOptions } from '@deal-city/table-ui/game';
import { getMotion, useAnchor } from '@deal-city/table-ui/motion';
import { resolveDrop, type DropResult } from '@deal-city/table-ui/play';
import { useLayoutEffect, useRef, useState, type MouseEvent, type PointerEvent as ReactPointerEvent } from 'react';

/** How far a finger travels before its press is a drag and no longer a tap. */
export const DRAG_START_PX = 10;
/** The dragged card's center is this far above the finger, so the thumb does not cover it. */
export const LIFT_PX = 60;
/** Raised this far, the card also lands where it is drawn; a card that only slipped sideways does not. */
const RAISED_PX = 24;
const RETURN_MS = 200;

/** Every play of the card but banking: `table` is the whole middle of the screen. */
const tablePlays = (legal: readonly Intent[], card: string) =>
  legal.filter((i) => i.type !== 'moveProperty' && i.type !== 'playToBank' && 'card' in i && i.card === card);

/** What dropping `card` on `zone` (`bank`, `table` or `player:<id>`) does. */
export function phoneDrop(legal: readonly Intent[], card: string, zone: string | null, view: GameView): DropResult {
  if (zone !== 'table') return resolveDrop(legal, card, zone, view);
  const intents = tablePlays(legal, card);
  if (intents.length === 0) return { kind: 'none' };
  if (intents.length === 1) return { kind: 'send', intent: intents[0]! };
  return { kind: 'choose', options: playOptions(intents, card) };
}

/** The zones that take the card now. */
export function phoneZones(legal: readonly Intent[], card: string, view: GameView): ReadonlySet<string> {
  const zones = ['bank', 'table', ...view.players.filter((p) => p.id !== view.me).map((p) => `player:${p.id}`)];
  return new Set(zones.filter((zone) => phoneDrop(legal, card, zone, view).kind !== 'none'));
}

interface Point {
  x: number;
  y: number;
}

export interface DragState {
  card: string;
  /** Zones that take the card: they light up. */
  ok: ReadonlySet<string>;
  /** The one under the finger. */
  over: string | null;
  at: Point;
}

interface Options {
  enabled: boolean;
  /** A new version of the table puts the card back: its choices were made on the old one. */
  version: number;
  zonesFor(card: string): ReadonlySet<string>;
  /** False when nothing came of the drop: the card glides back. */
  onDrop(card: string, zone: string | null): boolean;
}

export interface HandDrag {
  state: DragState | null;
  press(card: string, e: ReactPointerEvent<HTMLElement>): void;
  /** True for the click a browser may add at the end of a drag. */
  /** Puts the held card back. */
  cancel(): void;
  isDragClick(e: MouseEvent): boolean;
}

function zoneAt({ x, y }: Point, ok: ReadonlySet<string>): string | null {
  for (const el of document.elementsFromPoint?.(x, y) ?? []) {
    const zone = el.closest('[data-drop]')?.getAttribute('data-drop');
    if (zone && ok.has(zone)) return zone;
  }
  return null;
}

/** The zone under the finger, or else the one the card itself lies on. */
function landingAt(at: Point, start: Point, ok: ReadonlySet<string>): string | null {
  const raised = start.y - at.y >= RAISED_PX;
  return zoneAt(at, ok) ?? (raised ? zoneAt({ x: at.x, y: at.y - LIFT_PX }, ok) : null);
}

/** Dragging a hand card with one finger. The window follows the finger, so nothing on the table can lose it. */
export function useHandDrag(options: Options): HandDrag {
  const [state, setState] = useState<DragState | null>(null);
  const latest = useRef(options);
  const stop = useRef<(() => void) | null>(null);
  const dragged = useRef(false);
  const { enabled, version } = options;

  useLayoutEffect(() => {
    latest.current = options;
  });
  useLayoutEffect(() => () => stop.current?.(), [enabled, version]);

  const press = (card: string, e: ReactPointerEvent<HTMLElement>) => {
    dragged.current = false;
    if (!enabled || e.button !== 0 || stop.current) return;
    const el = e.currentTarget;
    const id = e.pointerId;
    const start = { x: e.clientX, y: e.clientY };
    let drag: DragState | null = null;
    const show = (next: DragState) => setState((drag = next));

    const onMove = (ev: PointerEvent) => {
      if (ev.pointerId !== id) return;
      const at = { x: ev.clientX, y: ev.clientY };
      if (drag) return show({ ...drag, at, over: landingAt(at, start, drag.ok) });
      if (Math.hypot(at.x - start.x, at.y - start.y) < DRAG_START_PX) return;
      const ok = latest.current.zonesFor(card);
      if (ok.size === 0) return end();
      dragged.current = true;
      show({ card, ok, at, over: landingAt(at, start, ok) });
    };
    const onUp = (ev: PointerEvent) => {
      if (ev.pointerId !== id) return;
      if (drag) {
        // The card is still drawn under the finger while the move is made, so its flight starts there.
        const landed = latest.current.onDrop(card, landingAt({ x: ev.clientX, y: ev.clientY }, start, drag.ok));
        if (!landed) glideBack(el, drag.at);
      }
      end();
    };
    const onCancel = (ev: PointerEvent) => {
      if (ev.pointerId === id) end();
    };
    const onSecondFinger = (ev: PointerEvent) => {
      if (ev.pointerId !== id) end();
    };
    const end = () => {
      stop.current = null;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      window.removeEventListener('pointerdown', onSecondFinger, true);
      setState(null);
    };
    stop.current = end;
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    window.addEventListener('pointerdown', onSecondFinger, true);
  };

  return {
    state,
    press,
    cancel: () => stop.current?.(),
    isDragClick: (e) => dragged.current && e.detail > 0,
  };
}

/** The hand card slides from where it was let go to its place. */
function glideBack(el: HTMLElement, at: Point): void {
  if (getMotion() === 'off' || typeof el.animate !== 'function') return;
  const r = el.getBoundingClientRect();
  const from = `${at.x - (r.left + r.width / 2)}px ${at.y - LIFT_PX - (r.top + r.height / 2)}px`;
  el.animate([{ translate: from }, { translate: '0px 0px' }], { duration: RETURN_MS, easing: 'ease-out' });
}

/** Class names for a drop zone while a card is dragged. */
export function zoneClass(drag: DragState | null, zone: string): string {
  if (!drag?.ok.has(zone)) return '';
  return drag.over === zone ? ' takes is-over' : ' takes';
}

/** The card being dragged, above the finger. */
export function DragGhost({ drag }: { drag: DragState }) {
  // It stands for the card, so the play's flight starts here.
  const ref = useAnchor<HTMLDivElement>(`card:${drag.card}`);
  return (
    <div ref={ref} className="held-card" aria-hidden="true" style={{ transform: `translate(${drag.at.x}px, ${drag.at.y - LIFT_PX}px) translate(-50%, -50%)` }}>
      <CardFace id={drag.card} className="card" />
    </div>
  );
}
