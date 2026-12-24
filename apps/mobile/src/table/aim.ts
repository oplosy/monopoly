import type { PropertyGroup } from '@deal-city/engine';
import { targetKey, type Aim } from '@deal-city/table-ui/play';

/** What a group offers the play being aimed: the whole group, or some of its cards. */
export interface GroupTargets {
  tone?: 'target' | 'dim';
  /** Picks the group, or its only valid card. Missing when there is a choice to make. */
  pick?: () => void;
  cards: { id: string; pick(): void }[];
}

export function groupTargets(aim: Aim | null, group: PropertyGroup): GroupTargets {
  if (!aim) return { cards: [] };
  const whole = aim.choices.get(targetKey('group', group.id));
  if (whole) return { tone: 'target', pick: whole, cards: [] };
  const cards = group.cards.flatMap((id) => {
    const pick = aim.choices.get(targetKey('card', id));
    return pick ? [{ id, pick }] : [];
  });
  if (cards.length === 0) return { tone: 'dim', cards };
  return { tone: 'target', pick: cards.length === 1 ? cards[0]!.pick : undefined, cards };
}
