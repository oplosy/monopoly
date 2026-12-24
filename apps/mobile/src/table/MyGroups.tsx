import type { PropertyGroup } from '@deal-city/engine';
import type { Aim } from '@deal-city/table-ui/play';
import { TEXT } from '../words';
import { groupTargets } from './aim';
import { GroupTile } from './GroupTile';
import { zoneClass, type DragState } from './hand-drag';
import { useWidth } from './measure';
import { byColor } from './order';
import { Spot } from './PhoneStage';
import { rowStep } from './sizes';

interface Props {
  groups: readonly PropertyGroup[];
  cardW: number;
  me: string;
  aim: Aim | null;
  drag: DragState | null;
  onGroup(group: PropertyGroup): void;
}

/** My groups in a row: side by side, overlapping when there are many. */
export function MyGroups({ groups, cardW, me, aim, drag, onGroup }: Props) {
  const [ref, room] = useWidth<HTMLElement>();
  const { step, scrolls } = rowStep(groups.length, cardW, room, { gap: 6, minStrip: 44 });
  return (
    <section ref={ref} className={`mine${scrolls ? ' is-scrolling' : ''}${zoneClass(drag, 'table')}`} data-drop="table" aria-label={TEXT.yourTable}>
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
      <Spot at={`tableau:${me}`} />
      {groups.length === 0 && <p className="empty">{TEXT.yourEmptyTable}</p>}
    </section>
  );
}
