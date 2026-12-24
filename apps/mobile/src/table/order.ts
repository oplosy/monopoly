import { COLOR_KEYS, type PropertyGroup } from '@deal-city/engine';

/** Groups in the deck's color order, so a group keeps its place as others come and go. */
export function byColor(groups: readonly PropertyGroup[]): PropertyGroup[] {
  return [...groups].sort((a, b) => COLOR_KEYS.indexOf(a.color) - COLOR_KEYS.indexOf(b.color));
}
