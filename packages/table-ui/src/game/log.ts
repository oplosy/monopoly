import { getCard, totalValue, type GameEvent } from '@deal-city/engine';
import { WORDS, colorNames, propertyName } from '../words';

export { plural } from '../words/en';

/** Maps a player id to a display name. */
export type Names = (playerId: string) => string;

/** Short name of a card for sentences ("Crimson Plaza", "a Pink/Orange wildcard", "5M"). */
export function cardName(id: string): string {
  const card = getCard(id);
  switch (card.type) {
    case 'money':
      return `${card.value}M`;
    case 'property':
      return propertyName(id);
    case 'wild':
      return WORDS.card.wildName(card.any ? null : colorNames(card.colors));
    case 'rent':
      return WORDS.card.rentName(card.any ? null : colorNames(card.colors));
    case 'action':
      return WORDS.actions[card.action].name;
  }
}

function playedText(e: Extract<GameEvent, { type: 'played' }>, name: Names): string {
  const who = name(e.playerId);
  const card = getCard(e.card);
  switch (e.as) {
    case 'bank':
      return card.type === 'money' ? WORDS.log.bankedMoney(who, card.value) : WORDS.log.bankedCard(who, cardName(e.card), card.value);
    case 'building':
      return WORDS.log.built(who, cardName(e.card));
    case 'property':
    case 'action':
      return WORDS.log.played(who, cardName(e.card));
  }
}

/** One log line per event, or null for events not worth a line. */
export function describeEvent(e: GameEvent, name: Names): string | null {
  const log = WORDS.log;
  switch (e.type) {
    case 'turnStarted':
      return log.turn(name(e.playerId));
    case 'drew':
      return log.drew(name(e.playerId), e.count);
    case 'deckReshuffled':
      return log.reshuffled;
    case 'played':
      return playedText(e, name);
    case 'moved':
      return log.moved(name(e.playerId), cardName(e.card), WORDS.colors[e.color].name);
    case 'justSayNo':
      return log.justSayNo(name(e.playerId), name(e.against));
    case 'accepted':
      return null;
    case 'actionCancelled':
      return log.cancelled(name(e.playerId));
    case 'paid':
      return e.cards.length ? log.paid(name(e.from), name(e.to), totalValue(e.cards)) : log.paidNothing(name(e.from), name(e.to));
    case 'stolen':
      return log.stole(name(e.to), e.cards.map(cardName).join(', '), name(e.from));
    case 'swapped':
      return log.swapped(name(e.a), cardName(e.cardA), name(e.b), cardName(e.cardB));
    case 'buildingsToBank':
      return log.buildingsToBank(name(e.playerId));
    case 'discarded':
      return log.discarded(name(e.playerId), e.cards.length);
    case 'playerRemoved':
      return log.left(name(e.playerId));
    case 'gameOver':
      return log.gameOver(name(e.winner));
  }
}
