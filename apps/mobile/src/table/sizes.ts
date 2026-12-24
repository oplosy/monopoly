export interface TableSizes {
  scale: number;
  /** Card widths in px: my hand, my table, opponents' tables. */
  hand: number;
  mine: number;
  theirs: number;
}

/** Px of height that names and controls keep on any screen, so the cards give way for them. */
const FIXED_H = 58;

/** Every card scales together, so a short screen shrinks them rather than overlapping them. */
export function tableSizes(width: number, height: number): TableSizes {
  const scale = Math.min((height - FIXED_H) / (390 - FIXED_H), width / 800);
  return { scale, hand: 96 * scale, mine: 64 * scale, theirs: 44 * scale };
}

export interface RowStep {
  /** Px from one card's left edge to the next one's. */
  step: number;
  /** The row is wider than its room and must scroll. */
  scrolls: boolean;
}

/** How `count` cards share a row: side by side, then overlapping down to `minStrip`, then scrolling. */
export function rowStep(count: number, cardW: number, room: number, { gap, minStrip }: { gap: number; minStrip: number }): RowStep {
  const wide = cardW + gap;
  if (count < 2) return { step: wide, scrolls: cardW > room };
  const fit = (room - cardW) / (count - 1);
  return { step: Math.max(minStrip, Math.min(wide, fit)), scrolls: fit < minStrip };
}
