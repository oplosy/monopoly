export const HINT_IDS = ['goal', 'plays', 'bank', 'pay'] as const;
export type HintId = (typeof HINT_IDS)[number];

interface Moment {
  /** I can play cards now. */
  myTurn: boolean;
  /** Cards are flying. */
  busy: boolean;
  /** What is open over the table. */
  sheet: 'none' | 'card' | 'pay' | 'other';
  /** The open card can be banked, or used for what it does. */
  canBankOrPlay: boolean;
}

/** The hint this moment calls for, if it was not given before. */
export function dueHint({ myTurn, busy, sheet, canBankOrPlay }: Moment, seen: readonly HintId[]): HintId | null {
  const fresh = (id: HintId) => (seen.includes(id) ? null : id);
  if (busy) return null;
  if (sheet === 'pay') return fresh('pay');
  if (!myTurn) return null;
  if (sheet === 'card') return canBankOrPlay ? fresh('bank') : null;
  return sheet === 'none' ? (fresh('goal') ?? fresh('plays')) : null;
}
