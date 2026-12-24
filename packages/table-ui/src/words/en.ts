import { ACTIONS, COLORS, COLOR_KEYS, MULTICOLOR_WILD_TEXT, PROPERTY_NAMES, type Color } from '@deal-city/engine';
import { CHARACTERS } from '../avatars/characters';
import type { Words } from './types';

export function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? '' : 's'}`;
}

/** The web game's English. Names and rules come from the engine, so they are written once. */
export const EN: Words = {
  locale: 'en',
  colors: Object.fromEntries(COLOR_KEYS.map((c) => [c, { name: COLORS[c].name, glyph: COLORS[c].glyph }])) as Record<Color, { name: string; glyph: string }>,
  properties: PROPERTY_NAMES,
  actions: ACTIONS,
  characters: CHARACTERS.map((c) => c.name),
  card: {
    fullSet: 'FULL SET',
    cards: (n) => plural(n, 'card'),
    setOf: (color, n) => `${color} · set of ${n}`,
    deed: 'DISTRICT DEED',
    bankNote: 'DEAL CITY BANK',
    backLines: ['DEAL', 'CITY'],
    wild: 'WILD',
    propertyWild: 'PROPERTY WILD',
    anyColor: 'Any color',
    any: 'ANY',
    noCash: MULTICOLOR_WILD_TEXT,
    rent: 'Rent',
    rentRule: (colors) =>
      colors
        ? `Every other player pays you rent for your ${colors.join(' or ')} properties.`
        : 'One player of your choice pays you rent for properties you own in any one color.',
    back: 'Card back',
    moneyLabel: (value) => `${value}M money`,
    propertyLabel: (name, color, value) => `${name}, ${color} property, worth ${value}M`,
    wildLabel: (colors, value) =>
      colors ? `Property wildcard, ${colors.join(' or ')}, worth ${value}M` : 'Property wildcard, any color, no cash value',
    currently: (label, color) => `${label}, currently ${color}`,
    rentLabel: (colors, value) => (colors ? `Rent, ${colors.join(' or ')}, worth ${value}M` : `Wild rent, any color, worth ${value}M`),
    actionLabel: (name, value) => `${name}, action, worth ${value}M`,
    wildName: (colors) => (colors ? `a ${colors.join('/')} wildcard` : 'a multicolor wildcard'),
    rentName: (colors) => (colors ? `${colors.join('/')} Rent` : 'Wild Rent'),
  },
  log: {
    unknownPlayer: 'Unknown player',
    turn: (who) => `${who}'s turn`,
    drew: (who, n) => `${who} drew ${plural(n, 'card')}`,
    reshuffled: 'The discard pile was shuffled into a new deck',
    bankedMoney: (who, value) => `${who} banked ${value}M`,
    bankedCard: (who, card, value) => `${who} banked ${card} as ${value}M`,
    built: (who, card) => `${who} built a ${card}`,
    played: (who, card) => `${who} played ${card}`,
    moved: (who, card, color) => `${who} moved ${card} to ${color}`,
    justSayNo: (who, against) => `${who} said Just Say No to ${against}`,
    cancelled: (who) => `The action against ${who} was cancelled`,
    paid: (from, to, value) => `${from} paid ${to} ${value}M`,
    paidNothing: (from, to) => `${from} had nothing to pay ${to}`,
    stole: (to, cards, from) => `${to} took ${cards} from ${from}`,
    swapped: (a, cardA, b, cardB) => `${a} swapped ${cardA} for ${b}'s ${cardB}`,
    buildingsToBank: (who) => `${who}'s buildings went to their bank`,
    discarded: (who, n) => `${who} discarded ${plural(n, 'card')}`,
    left: (who) => `${who} left the game`,
    gameOver: (winner) => `${winner} wins!`,
  },
  play: {
    property: (color) => (color ? `Play as a ${color} property` : 'Play as a property'),
    bank: (value) => `Bank it (+${value}M)`,
    passGo: 'Payday: draw 2 cards',
    birthday: "It's my birthday: everyone pays 2M",
    debtCollector: 'Collect 5M: pick a player',
    rent: 'Charge rent',
    slyDeal: 'Sly Deal: pick a property',
    forcedDeal: 'Forced Deal: pick two properties',
    dealBreaker: 'Deal Breaker: pick a complete set',
    house: 'Build a House',
    hotel: 'Build a Hotel',
    toNewGroup: (color, flip) => (flip ? `Flip to ${color}` : `Move to a new ${color} group`),
    toGroup: (color, size, flip) => {
      const group = `the ${color} group with ${plural(size, 'card')}`;
      return flip ? `Flip to ${color} and join ${group}` : `Move to ${group}`;
    },
    pickPayer: 'Pick a player to pay you 5M',
    pickSteal: 'Pick a property to steal',
    pickSet: 'Pick a complete set to take',
    pickBuild: 'Pick a complete set to build on',
    pickGive: 'Pick one of your properties to give away',
    pickTake: 'Now pick the property you want',
    gameOver: 'The game is over.',
    notYourTurn: "It's not your turn.",
    notNow: "You can't play cards right now.",
    noPlays: 'You have no plays left this turn.',
    cannot: "This card can't be played right now.",
  },
  ask: {
    rent: (who, amount) => `${who} charges ${amount}M rent`,
    debtCollector: (who, amount) => `${who} wants ${amount}M (Debt Collector)`,
    birthday: (who, amount) => `It's ${who}'s birthday: ${amount}M from everyone`,
    slyDeal: (who, card) => `${who} wants to steal ${card ?? 'a property'}`,
    forcedDeal: (who, gives, takes) => `${who} wants to swap ${gives ?? 'a property'} for ${takes ?? 'one of yours'}`,
    dealBreaker: (who, color) => `${who} wants to take ${color ? `the complete ${color} set` : 'a complete set'}`,
  },
};
