import { describe, expect, it } from 'vitest';
import { rowStep, tableSizes } from '../src/table/sizes';

describe('tableSizes', () => {
  it('meets the card widths the design promises', () => {
    expect(tableSizes(844, 390)).toEqual({ scale: 1, hand: 96, mine: 64, theirs: 44 });
    const small = tableSizes(740, 360);
    expect(small.hand).toBeGreaterThanOrEqual(84);
    expect(small.mine).toBeGreaterThanOrEqual(56);
    expect(small.theirs).toBeGreaterThanOrEqual(40);
  });

  it('shrinks everything when the browser bar takes height', () => {
    const cut = tableSizes(740, 300);
    const full = tableSizes(740, 360);
    expect(cut.hand).toBeLessThan(full.hand);
    expect(cut.mine).toBeLessThan(full.mine);
    expect(cut.theirs).toBeLessThan(full.theirs);
  });
});

describe('rowStep', () => {
  it('overlaps a full hand but leaves each card a strip to tap', () => {
    const { step, scrolls } = rowStep(12, 96, 630, { gap: 6, minStrip: 44 });
    expect(scrolls).toBe(false);
    expect(step).toBeGreaterThanOrEqual(44);
    expect(11 * step + 96).toBeLessThanOrEqual(630);
  });

  it('lays cards side by side when there is room', () => {
    expect(rowStep(3, 96, 630, { gap: 6, minStrip: 44 })).toEqual({ step: 102, scrolls: false });
  });

  it('scrolls rather than shrink the strip', () => {
    expect(rowStep(20, 64, 600, { gap: 6, minStrip: 44 })).toEqual({ step: 44, scrolls: true });
  });
});
