import { legalIntentsForView, totalValue, type Intent, type PropertyGroup } from '@deal-city/engine';
import {
  cardName, myRole, namesFrom, opponentsInOrder, playBlocker, playOptions,
} from '@deal-city/table-ui/game';
import { useStage, useStaged, useStageEffect } from '@deal-city/table-ui/motion';
import { resolveInteraction, startOption, useKeyedSelection, useNarration, type Aim, type LogEntry } from '@deal-city/table-ui/play';
import { useCallback, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { MatchSeat, SendResult } from '../match/types';
import { WORDS } from '@deal-city/table-ui/words';
import { useBack } from '../back';
import { dueHint, HINT_IDS, type HintId } from '../hints';
import { TEXT } from '../words';
import { groupTargets } from './aim';
import { Hand } from './Hand';
import { HintBubble } from './HintBubble';
import { DragGhost, phoneDrop, phoneZones, useHandDrag } from './hand-drag';
import { useScreen } from './measure';
import { MyGroups } from './MyGroups';
import { Opponent } from './Opponent';
import { Spot } from './PhoneStage';
import { ActionSheet } from './sheets/ActionSheet';
import { cardsOf, CardsSheet } from './sheets/CardsSheet';
import { MenuSheet } from './sheets/MenuSheet';
import { MoveSheet } from './sheets/MoveSheet';
import { PaySheet } from './sheets/PaySheet';
import { PlaySheet } from './sheets/PlaySheet';
import { Sheet } from './sheets/Sheet';
import { WinSheet } from './sheets/WinSheet';
import { SideColumn } from './SideColumn';
import { tableSizes } from './sizes';
import './table.css';

export interface PhoneTableProps {
  seats: readonly MatchSeat[];
  log: readonly LogEntry[];
  onSend(intent: Intent): Promise<SendResult>;
  /** Hints for a first game; without them none are shown. */
  hints?: { seen: readonly HintId[]; onSeen(ids: readonly HintId[]): void };
  onAgain(): void;
  onHome(): void;
}

/** What I opened. Its contents always come from the current view, so an open sheet never offers a stale move. */
type Open =
  /** `zone` is where the card was dropped: only the plays that fit it are offered. */
  | { sheet: 'card'; card: string; zone?: string }
  | { sheet: 'group'; group: string }
  | { sheet: 'player'; player: string }
  | { sheet: 'menu' }
  | { sheet: 'endTurn' };

/** The whole table on one landscape phone screen. */
export function PhoneTable({ seats, log, onSend, hints, onAgain, onHome }: PhoneTableProps) {
  // The stage shows each move as it arrives and plays its scenes over it.
  const stage = useStage();
  const game = useStaged((s) => s.game)!;
  const { view } = game;
  const busy = useStaged((s) => s.busy);
  const pulse = useStageEffect('turn') !== null;
  useLayoutEffect(() => stage.committed(game));
  const [room, screen] = useScreen();
  const sizes = tableSizes(screen.width, screen.height);
  const legal = useMemo(() => legalIntentsForView(view), [view]);
  const names = useMemo(() => Object.fromEntries(seats.map((s) => [s.playerId, s.name])), [seats]);
  const name = namesFrom(names);
  const line = useNarration(log, names);
  const role = myRole(view);
  const [open, setOpen] = useState<Open | null>(null);
  // An aim belongs to the table it was made on: any change to the table drops it.
  const [aimed, setAimed] = useState<{ version: number; aim: Aim } | null>(null);
  const aim = aimed?.version === view.version ? aimed.aim : null;
  const [refused, setRefused] = useState(-1);
  const [leaving, setLeaving] = useState(false);
  const sentAt = useRef(-1);
  const discardKey = role?.kind === 'discard' ? `discard:${view.turn.playerId}` : '';
  const [discards, setDiscards] = useKeyedSelection(discardKey, () => []);

  // What I was reading can leave the table: forget it, or it would open again later and hold up my drags.
  const gone =
    (open?.sheet === 'group' && !view.players.some((p) => p.groups.some((g) => g.id === open.group))) ||
    (open?.sheet === 'card' && !view.hand.includes(open.card)) ||
    (open?.sheet === 'endTurn' && view.turn.playerId !== view.me);
  if (gone) setOpen(null);

  const close = useCallback(() => setOpen(null), []);
  const send = (intent: Intent) => {
    // One move per table: a second tap in the same instant was meant for the table before it.
    if (sentAt.current === view.version || stage.getState().busy) return;
    sentAt.current = view.version;
    // Playing on puts a hint away like "Got it" does, also the one left behind the sheet.
    const read = [due, tableHint].filter((id) => id !== null);
    if (read.length > 0) hints?.onSeen(read);
    setOpen(null);
    setAimed(null);
    void onSend(intent).then((result) => {
      if (result.ok) return;
      sentAt.current = -1;
      setRefused(view.version);
    });
  };
  const aimAt = (card: string) => (prompt: string, choices: [string, () => void][]) => {
    setOpen(null);
    setAimed({ version: view.version, aim: { prompt, card, choices: new Map(choices) } });
  };
  const drag = useHandDrag({
    enabled: !aim && !open && !busy && !leaving,
    version: view.version,
    zonesFor: (card) => phoneZones(legal, card, view),
    onDrop: (card, zone) => {
      const drop = phoneDrop(legal, card, zone, view);
      if (drop.kind === 'none') return false;
      if (drop.kind === 'send') send(drop.intent);
      else if (drop.options.length > 1 || !startOption(drop.options[0]!, { send, aimAt: aimAt(card) })) {
        setOpen({ sheet: 'card', card, zone: zone! });
      }
      return drop.kind === 'send';
    },
  });
  const interaction = resolveInteraction({
    view, legal, role, aim,
    selected: open?.sheet === 'card' ? { zone: 'hand', card: open.card } : null,
    payPicked: [],
    discardPicked: discards,
    actions: {
      select: (next) => setOpen(next && { sheet: 'card', card: next.card }),
      cancel: () => setAimed(null),
      togglePay: () => undefined,
      toggleDiscard: (id) =>
        setDiscards((ids) => {
          if (ids.includes(id)) return ids.filter((x) => x !== id);
          return role?.kind === 'discard' && ids.length < role.count ? [...ids, id] : ids;
        }),
    },
  });

  useBack(() => (view.winner ? onHome() : setLeaving(true)));
  useBack(() => setAimed(null), aim !== null);
  useBack(drag.cancel, drag.state !== null);

  const seatOf = (id: string) => seats.find((s) => s.playerId === id)!;
  const me = view.players.find((p) => p.id === view.me)!;
  const active = view.winner ? null : view.turn.playerId;
  const myTurn = active === view.me && view.turn.phase === 'play';
  const onGroup = (group: PropertyGroup) => {
    const targets = groupTargets(aim, group);
    if (targets.pick) targets.pick();
    else if (!aim || targets.cards.length > 0) setOpen({ sheet: 'group', group: group.id });
  };
  const playable = view.hand.filter((id) => playBlocker(view, playOptions(legal, id)) === null).length;
  const action =
    role?.kind === 'discard'
      ? { label: TEXT.discardAsk(role.count), disabled: discards.length !== role.count, run: () => send({ type: 'discard', cards: [...discards] }) }
      : { label: TEXT.endTurn, disabled: !myTurn, run: () => (playable > 0 ? setOpen({ sheet: 'endTurn' }) : send({ type: 'endTurn' })) };

  const groupSheet = (id: string): ReactNode => {
    const owner = view.players.find((p) => p.groups.some((g) => g.id === id));
    const group = owner?.groups.find((g) => g.id === id);
    if (!owner || !group) return null;
    const targets = groupTargets(aim, group);
    if (targets.cards.length > 0) {
      return (
        <CardsSheet
          label={TEXT.pickCard}
          cards={targets.cards.map((c) => ({ id: c.id, color: group.color, onPick: () => (setOpen(null), c.pick()) }))}
          onClose={close}
        />
      );
    }
    if (owner.id === view.me) return <MoveSheet key={view.version} group={group} groups={owner.groups} legal={legal} onSend={send} onClose={close} />;
    return <CardsSheet label={TEXT.groupName(TEXT.whose(name(owner.id)), WORDS.colors[group.color].name)} cards={cardsOf(group)} onClose={close} />;
  };

  // What I must answer, and the winner, wait for the cards to land; once shown they stay, whoever moves.
  const asked = view.winner ? 'won' : role?.kind === 'pay' ? `pay:${role.pending.cardIds.join()}` : role && role.kind !== 'discard' ? `answer:${view.version}` : '';
  const [shown, setShown] = useState('');
  if (!busy && shown !== asked) setShown(asked);
  const held = asked !== '' && shown !== asked;

  const paying = !held && !view.winner && role?.kind === 'pay';
  const opened = !held && !view.winner && (!role || role.kind === 'discard') && open?.sheet === 'card' ? playOptions(legal, open.card) : null;
  const kinds = opened?.map((o) => o.kind) ?? [];
  const over = paying ? 'pay' : opened ? 'card' : open || aim || leaving || asked ? 'other' : 'none';
  const seen = hints?.seen ?? HINT_IDS;
  const due = dueHint({ myTurn, busy, sheet: over, canBankOrPlay: kinds.includes('bank') && kinds.length > 1 }, seen);
  const tableHint = dueHint({ myTurn, busy: false, sheet: 'none', canBankOrPlay: false }, seen);
  const hint = due && <HintBubble id={due} onSeen={() => hints?.onSeen([due])} onSkip={() => hints?.onSeen(HINT_IDS)} />;

  let sheet: ReactNode = null;
  if (held) {
    sheet = null;
  } else if (view.winner) {
    sheet = (
      <WinSheet
        view={view} winner={view.winner} name={name} avatar={seatOf(view.winner).avatar}
        onAgain={onAgain} onHome={onHome}
      />
    );
  } else if (role?.kind === 'pay') {
    sheet = <PaySheet key="pay" view={view} amount={role.amount} name={name} hint={hint} onSend={send} />;
  } else if (role?.kind === 'respond' || role?.kind === 'counter') {
    // A new answer is a new sheet, so a tap meant for the last one cannot land on it.
    sheet = <ActionSheet key={view.version} view={view} legal={legal} name={name} cancelledBy={role.kind === 'counter' ? role.targets : []} onSend={send} />;
  } else if (open?.sheet === 'card' && view.hand.includes(open.card)) {
    const drop = open.zone ? phoneDrop(legal, open.card, open.zone, view) : null;
    const options = drop?.kind === 'choose' ? drop.options : playOptions(legal, open.card);
    sheet = (
      <PlaySheet
        key={`${open.card}:${view.version}`} card={open.card} options={options} view={view} name={name}
        initialOpen={drop && options.length === 1 ? options[0]!.kind : null}
        hint={hint} onClose={close} send={send} aimAt={aimAt(open.card)}
      />
    );
  } else if (open?.sheet === 'group') {
    sheet = groupSheet(open.group);
  } else if (open?.sheet === 'player') {
    const player = view.players.find((p) => p.id === open.player)!;
    const label = player.id === view.me ? TEXT.yourBank(totalValue(me.bank)) : TEXT.opponent(name(player.id), player.handCount, totalValue(player.bank));
    const cards = [...(player.id === view.me ? [] : player.groups.flatMap(cardsOf)), ...player.bank.map((id) => ({ id }))];
    sheet = <CardsSheet label={label} note={cards.length === 0 ? TEXT.nothingHere : undefined} cards={cards} onClose={close} />;
  } else if (open?.sheet === 'menu') {
    sheet = <MenuSheet onHome={onHome} onClose={close} />;
  } else if (open?.sheet === 'endTurn' && myTurn) {
    sheet = (
      <Sheet label={TEXT.endTurn} onClose={close} className="menu-sheet">
        <p className="sheet-title">{TEXT.endTurnAsk(Math.min(playable, view.turn.playsLeft))}</p>
        <button type="button" className="choice primary" onClick={() => send({ type: 'endTurn' })}>
          {TEXT.endTurn}
        </button>
        <button type="button" className="choice" onClick={close}>
          {TEXT.keepPlaying}
        </button>
      </Sheet>
    );
  }

  const heading = active === view.me ? TEXT.yourTurn : active ? TEXT.theirTurn(name(active)) : '';
  const vars = {
    '--k': sizes.scale, '--hand': `${sizes.hand}px`, '--mine': `${sizes.mine}px`, '--theirs': `${sizes.theirs}px`,
  } as CSSProperties;
  return (
    <main ref={room} className={aim ? 'phone-table is-aiming' : 'phone-table'} style={vars}>
      <header className="top">
        <button type="button" className="menu" aria-label={TEXT.menu} onClick={() => setOpen({ sheet: 'menu' })}>
          <i aria-hidden="true" />
        </button>
        {opponentsInOrder(view).map((p) => (
          <Opponent
            key={p.id} player={p} seat={seatOf(p.id)} active={p.id === active} aim={aim} drag={drag.state}
            onOpen={() => setOpen({ sheet: 'player', player: p.id })} onGroup={onGroup}
          />
        ))}
      </header>
      <p className="narrator" role="status">
        {refused === view.version ? TEXT.refused : (line ?? heading)}
      </p>
      <MyGroups groups={me.groups} cardW={sizes.mine} me={view.me} aim={aim} drag={drag.state} onGroup={onGroup} />
      <Hand cards={view.hand} cardW={sizes.hand} me={view.me} interaction={interaction} drag={drag} />
      {drag.state && <DragGhost drag={drag.state} />}
      <SideColumn
        me={view.me}
        deckCount={view.deckCount} discard={view.discard} bank={me.bank} myTurn={myTurn} playsLeft={view.turn.playsLeft}
        drag={drag.state} onBank={() => setOpen({ sheet: 'player', player: view.me })} action={{ ...action, disabled: action.disabled || busy }}
      />
      <Spot at="center" className="center" />
      {pulse && (
        <p className="turn-pulse" aria-hidden="true">
          {TEXT.yourTurn}
        </p>
      )}
      {aim && (
        <div className="aim">
          <p>
            <b>{aim.card && cardName(aim.card)}</b> {aim.prompt}
          </p>
          <button type="button" className="choice" onClick={() => setAimed(null)}>
            {TEXT.cancel}
          </button>
        </div>
      )}
      {over === 'none' && hint}
      {sheet}
      {leaving && (
        <Sheet label={TEXT.screens.home} onClose={() => setLeaving(false)} className="menu-sheet">
          <p className="sheet-title">{TEXT.screens.leaveAsk}</p>
          <button type="button" className="choice primary" onClick={() => setLeaving(false)}>
            {TEXT.keepPlaying}
          </button>
          <button type="button" className="choice" onClick={onHome}>
            {TEXT.screens.home}
          </button>
        </Sheet>
      )}
    </main>
  );
}
