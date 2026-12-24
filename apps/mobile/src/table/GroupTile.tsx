import { COLORS, groupRent, isComplete, type PropertyGroup } from '@deal-city/engine';
import { CardFace } from '@deal-city/table-ui/cards';
import type { CSSProperties } from 'react';
import { TEXT } from '../text';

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
  const complete = isComplete(group);
  const rent = groupRent(group);
  return (
    <button
      type="button"
      className={['tile', complete && 'is-complete', tone && `is-${tone}`].filter(Boolean).join(' ')}
      style={style}
      data-group={group.id}
      aria-label={TEXT.group(whose, info.name, group.cards.length, info.setSize, rent)}
      onClick={onTap}
    >
      <CardFace id={group.cards.at(-1)!} activeColor={group.color} className="card" />
      <span className="tile-facts" aria-hidden="true">
        <b>{`${group.cards.length}/${info.setSize}`}</b>
        <span>{TEXT.money(rent)}</span>
      </span>
      {(group.house || group.hotel) && (
        <span className="tile-buildings" aria-hidden="true">
          {group.house && <i className="is-house" />}
          {group.hotel && <i className="is-hotel" />}
        </span>
      )}
    </button>
  );
}
