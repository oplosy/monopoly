import type { PropertyGroup } from '@deal-city/engine';
import type { Aim } from '@deal-city/table-ui/play';
import { TEXT } from '../text';
import { groupTargets } from './aim';
import { GroupTile } from './GroupTile';
import { useWidth } from './measure';
import { byColor } from './order';
import { rowStep } from './sizes';

interface Props {
  groups: readonly PropertyGroup[];
  cardW: number;
  aim: Aim | null;
  onGroup(group: PropertyGroup): void;
}

/** My groups in a row: side by side, overlapping when there are many. */
export function MyGroups({ groups, cardW, aim, onGroup }: Props) {
  const [ref, room] = useWidth<HTMLElement>();
  const { step, scrolls } = rowStep(groups.length, cardW, room, { gap: 6, minStrip: 44 });
  return (
    <section ref={ref} className={scrolls ? 'mine is-scrolling' : 'mine'} aria-label={TEXT.yourTable}>
      {byColor(groups).map((g, i) => (
        <GroupTile
          key={g.id}
          group={g}
          whose={TEXT.your}
          style={{ marginLeft: i === 0 ? 0 : step - cardW }}
          tone={groupTargets(aim, g).tone}
          onTap={() => onGroup(g)}
        />
      ))}
      {groups.length === 0 && <p className="empty">{TEXT.yourEmptyTable}</p>}
    </section>
  );
}
