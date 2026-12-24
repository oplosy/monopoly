import {
  COLORS, HAND_LIMIT, applyIntent, autoPayment, candidateIntents, cardColors, getCard, hasWon, payableAssets, stateFromView, totalValue,
  type GameState, type GameView, type Intent, type Pending, type Player,
} from '@deal-city/engine';
import { completeColorCount, positionValue } from './value';

/** A loss or gain worth the cancel card: about a well-advanced set, or a big payment. */
const CANCEL_VALUE = 12;
const CANCEL_MONEY = 5;
/** Free moves must gain at least this much, so a card never wanders back and forth. */
const MOVE_GAIN = 1;
const STEAL_GAIN = 5;

const seat = (s: GameState, id: string): Player => s.players.find((p) => p.id === id)!;
const gainOf = (before: GameState, after: GameState, id: string): number => positionValue(seat(after, id)) - positionValue(seat(before, id));
const canPay = (p: Player): number => totalValue(payableAssets(p));

/**
 * The best move for the view's player, by simple rules (spec 2026-12-24-mobile-app §5). It sees only
 * what that player sees. `random` returns a number in [0, 1) and only breaks ties.
 *
 * Moves are tried on a state rebuilt from the view. Opponents' hands are empty there, so nobody
 * cancels and a steal takes effect at once: the result shows what the move is worth if it goes through.
 */
export function chooseIntent(view: GameView, random: () => number): Intent {
  const state = stateFromView(view);
  const me = view.me;
  const candidates = candidateIntents(state, me);
  if (candidates.length === 0) throw new Error(`nothing to decide for ${me}`);
  if (state.turn.phase === 'awaitingResponses') return answer(state, me, candidates);
  if (state.turn.phase === 'discard') return { type: 'discard', cards: leastUseful(seat(state, me)) };

  const crowded = seat(state, me).hand.length > HAND_LIMIT;
  let top = 0;
  let best: Intent[] = [];
  for (const intent of candidates) {
    if (intent.type === 'endTurn') continue;
    const result = applyIntent(state, me, intent);
    if (!result.ok) continue;
    const value = playValue(state, result.state, me, intent) + (crowded && intent.type !== 'moveProperty' ? 4 : 0);
    if (value <= 0 || value < top) continue;
    if (value > top) best = [];
    top = value;
    best.push(intent);
  }
  return best[Math.floor(random() * best.length)] ?? { type: 'endTurn' };
}

function playValue(before: GameState, after: GameState, me: string, intent: Intent): number {
  if (after.winner === me) return Infinity;
  const gain = gainOf(before, after, me);
  switch (intent.type) {
    case 'playProperty':
      return gain + 5;
    case 'moveProperty':
      return gain > MOVE_GAIN ? gain : -Infinity;
    case 'playHouse':
    case 'playHotel':
      return gain;
    case 'playPassGo':
      return 8;
    case 'playSlyDeal':
    case 'playForcedDeal':
    case 'playDealBreaker': {
      const victim = before.players.find((p) => p.id !== me && gainOf(before, after, p.id) !== 0);
      const loss = victim ? -gainOf(before, after, victim.id) : 0;
      // Against a player one set from winning, holding them back is reason enough.
      const threat = victim !== undefined && completeColorCount(victim) >= 2;
      if (gain <= STEAL_GAIN && !(threat && loss > 0)) return -Infinity;
      return gain + loss * (threat ? 1.5 : 0.5);
    }
    case 'playRent':
      return collected(after, 1 + intent.doubles.length);
    case 'playDebtCollector':
    case 'playBirthday':
      return collected(after, 1);
    case 'playToBank':
      return bankValue(seat(before, me), intent.card);
    default:
      return -Infinity;
  }
}

/** What a demand brings in, less the cards it uses. Nothing is pending when nobody can pay. */
function collected(after: GameState, cards: number): number {
  const pending = after.pending;
  if (!pending) return -Infinity;
  const total = pending.targets.reduce((sum, t) => sum + (t.stage === 'pay' ? Math.min(pending.amount, canPay(seat(after, t.playerId))) : 0), 0);
  return 2 * total - 3 * cards;
}

function bankValue(p: Player, id: string): number {
  const card = getCard(id);
  if (card.type === 'action' && (card.action === 'justSayNo' || card.action === 'dealBreaker')) return -Infinity;
  return card.value * (totalValue(p.bank) < 5 ? 2 : 0.5) - (card.type === 'money' ? 0 : 4);
}

function answer(state: GameState, me: string, candidates: Intent[]): Intent {
  const payment = candidates.find((i) => i.type === 'pay');
  if (payment) return payment;
  const cancel = candidates.find((i) => i.type === 'respondJustSayNo');
  const accept = candidates.find((i) => i.type === 'acceptAction')!;
  if (!cancel || cancel.type !== 'respondJustSayNo') return accept;
  const target = cancel.targetPlayer ?? me;
  return worthCancelling(state, state.pending!, me, target) ? cancel : accept;
}

/** Whether what `target` faces matters enough to `me`, its victim or the player who wants it to happen. */
function worthCancelling(state: GameState, pending: Pending, me: string, target: string): boolean {
  if (pending.kind === 'dealBreaker') return true;
  if (pending.amount > 0 && Math.min(pending.amount, canPay(seat(state, target))) >= CANCEL_MONEY) return true;
  const after = seenThrough(state, pending, target);
  if (!after) return false;
  const gain = gainOf(state, after, me);
  return hasWon(seat(after, pending.actorId)) || (me === target ? -gain : gain) >= CANCEL_VALUE;
}

/** The table once `target` has accepted the action and paid what it asks. */
function seenThrough(state: GameState, pending: Pending, target: string): GameState | null {
  const targets = pending.targets.map((t) => (t.playerId === target ? { ...t, stage: 'respond' as const } : t));
  const accepted = applyIntent({ ...state, pending: { ...pending, targets } }, target, { type: 'acceptAction' });
  if (!accepted.ok) return null;
  const owes = accepted.state.pending?.targets.some((t) => t.playerId === target && t.stage === 'pay');
  if (!owes) return accepted.state;
  const paid = applyIntent(accepted.state, target, { type: 'pay', cards: autoPayment(seat(accepted.state, target), pending.amount) });
  return paid.ok ? paid.state : null;
}

/** The cards to throw away at the hand limit, least useful first. */
function leastUseful(p: Player): string[] {
  return [...p.hand]
    .map((id) => ({ id, worth: keepValue(p, id) }))
    .sort((a, b) => a.worth - b.worth || a.id.localeCompare(b.id))
    .slice(0, p.hand.length - HAND_LIMIT)
    .map((x) => x.id);
}

function keepValue(p: Player, id: string): number {
  const card = getCard(id);
  if (card.type === 'action' && (card.action === 'justSayNo' || card.action === 'dealBreaker')) return 1000;
  if (card.type !== 'property' && card.type !== 'wild') return card.value;
  const now = positionValue(p);
  return Math.max(
    ...cardColors(id).map((color) => {
      const open = p.groups.find((g) => g.color === color && g.cards.length < COLORS[color].setSize);
      const grown = open ? { ...open, cards: [...open.cards, id] } : { id: 'new', color, cards: [id], house: null, hotel: null };
      return positionValue({ bank: p.bank, groups: [...p.groups.filter((g) => g !== open), grown] }) - now;
    }),
  );
}
