import { COLORS, isComplete, isRentable, totalValue, type Color, type Player, type PropertyGroup } from '@deal-city/engine';

/** The cards a player has on the table: all that a position's value depends on. */
export type Holdings = Pick<Player, 'bank' | 'groups'>;

const SPARE_GROUP = 1;
const SPARE_COMPLETE = 10;

function groupValue(g: PropertyGroup): number {
  if (isComplete(g)) return 100 + (g.house ? 8 : 0) + (g.hotel ? 8 : 0);
  // Only any-colour wildcards: no rent, and no set without a real property.
  if (!isRentable(g)) return SPARE_GROUP;
  return 30 * (g.cards.length / COLORS[g.color].setSize) ** 2;
}

/** How close a player is to winning, with a little for money in the bank. Only the best group of a colour counts in full. */
export function positionValue(p: Holdings): number {
  const best = new Map<Color, PropertyGroup>();
  for (const g of p.groups) {
    const rival = best.get(g.color);
    if (!rival || groupValue(g) > groupValue(rival)) best.set(g.color, g);
  }
  let value = 0;
  for (const g of p.groups) value += best.get(g.color) === g ? groupValue(g) : isComplete(g) ? SPARE_COMPLETE : SPARE_GROUP;
  const bank = totalValue(p.bank);
  return value + Math.min(bank, 10) + Math.max(0, bank - 10) * 0.3;
}

export function completeColorCount(p: Holdings): number {
  return new Set(p.groups.filter(isComplete).map((g) => g.color)).size;
}
