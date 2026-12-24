import {
  CARD_BY_ID, COLORS, COLOR_KEYS, applyIntent, autoIntent, cardColors, waitingOn,
  type GameState, type Pending, type Player, type PropertyGroup,
} from '@deal-city/engine';
import type { MatchSeat, SavedMatch } from './types';

export type ParsedSave = { ok: true; save: SavedMatch } | { ok: false; reason: 'unreadable' | 'newer' };

const FORMAT = 1;
const PHASES = ['play', 'awaitingResponses', 'discard'];
const KINDS = ['rent', 'debtCollector', 'birthday', 'slyDeal', 'forcedDeal', 'dealBreaker'];
const STAGES = ['respond', 'counter', 'pay', 'done', 'cancelled'];

export function serializeSave(save: SavedMatch): string {
  return JSON.stringify(save);
}

/** Reads a save back. Whatever the text holds, this never throws, and an accepted save can be played on. */
export function parseSave(raw: string): ParsedSave {
  try {
    const data: unknown = JSON.parse(raw);
    if (isRecord(data) && isCount(data.format) && data.format > FORMAT) return { ok: false, reason: 'newer' };
    if (isSave(data)) return { ok: true, save: data };
  } catch {
    // Not JSON, or so wrong that a check tripped over it.
  }
  return { ok: false, reason: 'unreadable' };
}

type Loose<T> = { [K in keyof T]?: unknown };

const isRecord = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const isCount = (x: unknown): x is number => Number.isInteger(x) && (x as number) >= 0;
const isText = (x: unknown): x is string => typeof x === 'string' && x !== '';
const isListOf = <T>(x: unknown, check: (item: unknown) => item is T): x is T[] => Array.isArray(x) && x.every(check);
const isCard = (x: unknown): x is string => typeof x === 'string' && CARD_BY_ID.has(x);
const isUnique = (items: readonly unknown[]): boolean => new Set(items).size === items.length;

function isSave(x: unknown): x is SavedMatch {
  if (!isRecord(x) || x.format !== FORMAT || !isListOf(x.seats, isSeat) || !isState(x.state)) return false;
  const { seats, state } = x;
  return (
    (seats.length === 2 || seats.length === 3) &&
    seats.filter((s) => !s.bot).length === 1 &&
    isUnique(seats.map((s) => s.playerId)) &&
    seats.length === state.players.length &&
    seats.every((s, i) => s.playerId === state.players[i]!.id) &&
    canGoOn(state)
  );
}

function isSeat(x: unknown): x is MatchSeat {
  return isRecord(x) && isText(x.playerId) && typeof x.name === 'string' && isCount(x.avatar) && typeof x.bot === 'boolean';
}

function isState(x: unknown): x is GameState {
  if (!isRecord(x)) return false;
  const s: Loose<GameState> = x;
  if (!isListOf(s.players, isPlayer) || !isListOf(s.deck, isCard) || !isListOf(s.discard, isCard)) return false;
  if (s.winner !== null || !isCount(s.version) || !isCount(s.nextGroupId)) return false;
  const ids = s.players.map((p) => p.id);
  const { turn, pending, rngState } = s;
  if (!isRecord(turn) || !ids.includes(turn.playerId as string) || !isCount(turn.playsLeft) || !PHASES.includes(turn.phase as string)) return false;
  if ((turn.phase === 'awaitingResponses') !== (pending !== null)) return false;
  const groupIds = s.players.flatMap((p) => p.groups.map((g) => g.id));
  if (pending !== null && !isPending(pending, ids, groupIds)) return false;
  if (!isRecord(rngState) || !isListOf(rngState.key, isCount) || rngState.key.length !== 8 || !isCount(rngState.counter)) return false;
  return hasSoundCards(s as GameState);
}

function isPlayer(x: unknown): x is Player {
  return isRecord(x) && isText(x.id) && isListOf(x.hand, isCard) && isListOf(x.bank, isCard) && isListOf(x.groups, isGroup);
}

function isGroup(x: unknown): x is PropertyGroup {
  if (!isRecord(x) || !isText(x.id) || !isListOf(x.cards, isCard)) return false;
  const color = COLOR_KEYS.find((c) => c === x.color);
  return (
    color !== undefined &&
    x.cards.length > 0 &&
    x.cards.length <= COLORS[color].setSize &&
    x.cards.every((id) => cardColors(id).includes(color)) &&
    isBuilding(x.house, 'house') &&
    isBuilding(x.hotel, 'hotel')
  );
}

function isBuilding(x: unknown, kind: 'house' | 'hotel'): boolean {
  if (x === null) return true;
  const card = isCard(x) ? CARD_BY_ID.get(x) : undefined;
  return card?.type === 'action' && card.action === kind;
}

function isPending(x: unknown, ids: readonly string[], groupIds: readonly string[]): x is Pending {
  if (!isRecord(x)) return false;
  const p: Loose<Pending> = x;
  return (
    KINDS.includes(p.kind as string) &&
    ids.includes(p.actorId as string) &&
    isListOf(p.cardIds, isCard) &&
    p.cardIds.length > 0 &&
    isCount(p.amount) &&
    [p.targetCard, p.myCard].every((id) => id === undefined || isCard(id)) &&
    (p.targetGroup === undefined || groupIds.includes(p.targetGroup as string)) &&
    Array.isArray(p.targets) &&
    p.targets.every((t) => isRecord(t) && t.playerId !== p.actorId && ids.includes(t.playerId as string) && STAGES.includes(t.stage as string) && isCount(t.jsnCount))
  );
}

/** All 106 cards are somewhere, each once, and new groups will get ids of their own. */
function hasSoundCards(s: GameState): boolean {
  const groups = s.players.flatMap((p) => p.groups);
  const cards = [
    ...s.deck,
    ...s.discard,
    ...s.players.flatMap((p) => [...p.hand, ...p.bank]),
    ...groups.flatMap((g) => [...g.cards, g.house, g.hotel].filter((id) => id !== null)),
  ];
  return (
    cards.length === CARD_BY_ID.size &&
    isUnique(cards) &&
    isUnique(groups.map((g) => g.id)) &&
    !groups.some((g) => Number(g.id.replace(/^g/, '')) >= s.nextGroupId)
  );
}

/** Someone has a move to make, and the engine accepts the plainest one. */
function canGoOn(s: GameState): boolean {
  const waiting = waitingOn(s);
  return waiting.length > 0 && waiting.every((id) => {
    const intent = autoIntent(s, id);
    return intent !== null && applyIntent(s, id, intent).ok;
  });
}
