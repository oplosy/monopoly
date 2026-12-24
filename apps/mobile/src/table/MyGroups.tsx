import type { PropertyGroup } from '@deal-city/engine';
import { TEXT } from '../text';
import { GroupTile } from './GroupTile';
import { useWidth } from './measure';
import { byColor } from './order';
import { rowStep } from './sizes';

/** My groups in a row: side by side, overlapping when there are many. */
export function MyGroups({ groups, cardW }: { groups: readonly PropertyGroup[]; cardW: number }) {
  const [ref, room] = useWidth<HTMLElement>();
  const { step, scrolls } = rowStep(groups.length, cardW, room, { gap: 6, minStrip: 44 });
  return (
    <section ref={ref} className={scrolls ? 'mine is-scrolling' : 'mine'} aria-label={TEXT.yourTable}>
      {byColor(groups).map((g, i) => (
        <GroupTile key={g.id} group={g} whose={TEXT.your} style={{ marginLeft: i === 0 ? 0 : step - cardW }} />
      ))}
      {groups.length === 0 && <p className="empty">{TEXT.yourEmptyTable}</p>}
    </section>
  );
}
