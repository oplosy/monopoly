import { COLORS, groupRent, isComplete, type PropertyGroup } from '@deal-city/engine';
import { CardFace } from '@deal-city/table-ui/cards';
import { useLanded, useStageEffect } from '@deal-city/table-ui/motion';
import type { CSSProperties } from 'react';
import { WORDS } from '@deal-city/table-ui/words';
import { TEXT } from '../words';
import { Spot, useAnchors } from './PhoneStage';

interface Props {
  group: PropertyGroup;
  /** "Your" or "Bora's". */
  whose: string;
  /** Valid for the play being aimed, or out of it while something else is. */
  tone?: 'target' | 'dim';
  style?: CSSProperties;
  onTap?(): void;
}

/** One color group as a single card: its top card, how much of the set it is, and its rent. */
export function GroupTile({ group, whose, tone, style, onTap }: Props) {
  const info = COLORS[group.color];
  const [first, ...covered] = [...group.cards, ...[group.house, group.hotel].flatMap((id) => id ?? [])] as [string, ...string[]];
  const landed = useLanded([first, ...covered]);
  const has = (id: string | null) => (id && landed.includes(id) ? id : null);
  // Cards still in the air are not in the group yet, to the eye.
  const cards = group.cards.filter(has);
  const shown = { ...group, cards, house: has(group.house), hotel: has(group.hotel) };
  const empty = cards.length === 0;
  const complete = !empty && isComplete(shown);
  const celebrating = useStageEffect(`group:${group.id}`) !== null;
  // The tile moves with its first card, so it glides when the row closes up.
  const ref = useAnchors<HTMLButtonElement>(`card:${first}`, `group:${group.id}`);
  return (
    <button
      ref={ref}
      type="button"
      className={['tile', complete && 'is-complete', celebrating && 'is-celebrating', tone && `is-${tone}`].filter(Boolean).join(' ')}
      style={empty ? { ...style, visibility: 'hidden' } : style}
      data-group={group.id}
      aria-label={TEXT.group(whose, WORDS.colors[group.color].name, group.cards.length, info.setSize, groupRent(group))}
      onClick={onTap}
    >
      {covered.map((id) => (
        <Spot key={id} at={`card:${id}`} className="covered" />
      ))}
      <CardFace id={cards.at(-1) ?? first} activeColor={group.color} className="card" />
      <span className="tile-facts" aria-hidden="true">
        <b>{`${cards.length}/${info.setSize}`}</b>
        <span>{TEXT.money(groupRent(empty ? group : shown))}</span>
      </span>
      {(shown.house || shown.hotel) && (
        <span className="tile-buildings" aria-hidden="true">
          {shown.house && <i className="is-house" />}
          {shown.hotel && <i className="is-hotel" />}
        </span>
      )}
    </button>
  );
}
