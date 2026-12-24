import type { ActionKind, Color } from '@deal-city/engine';

/** Every word the shared table shows or says. Players, cards and colours arrive as names already. */
export interface Words {
  /** For upper-casing: a Turkish i becomes İ. */
  locale: string;
  colors: Record<Color, { name: string; glyph: string }>;
  properties: Record<Color, readonly string[]>;
  actions: Record<ActionKind, { name: string; text: string }>;
  characters: readonly string[];
  /** Printed on cards, and their spoken labels. `colors` is null on a card that takes any colour. */
  card: {
    fullSet: string;
    cards(n: number): string;
    setOf(color: string, n: number): string;
    deed: string;
    bankNote: string;
    /** The game's name on the back of a card, in two short words. */
    backLines: readonly [string, string];
    wild: string;
    propertyWild: string;
    anyColor: string;
    any: string;
    noCash: string;
    rent: string;
    rentRule(colors: readonly string[] | null): string;
    back: string;
    moneyLabel(value: number): string;
    propertyLabel(name: string, color: string, value: number): string;
    wildLabel(colors: readonly string[] | null, value: number): string;
    currently(label: string, color: string): string;
    rentLabel(colors: readonly string[] | null, value: number): string;
    actionLabel(name: string, value: number): string;
    /** A wildcard and a rent card inside a sentence. */
    wildName(colors: readonly string[] | null): string;
    rentName(colors: readonly string[] | null): string;
  };
  /** One line per event. */
  log: {
    unknownPlayer: string;
    turn(who: string): string;
    drew(who: string, n: number): string;
    reshuffled: string;
    bankedMoney(who: string, value: number): string;
    bankedCard(who: string, card: string, value: number): string;
    built(who: string, card: string): string;
    played(who: string, card: string): string;
    moved(who: string, card: string, color: string): string;
    justSayNo(who: string, against: string): string;
    cancelled(who: string): string;
    paid(from: string, to: string, value: number): string;
    paidNothing(from: string, to: string): string;
    stole(to: string, cards: string, from: string): string;
    swapped(a: string, cardA: string, b: string, cardB: string): string;
    buildingsToBank(who: string): string;
    discarded(who: string, n: number): string;
    left(who: string): string;
    gameOver(winner: string): string;
  };
  /** Ways to play a card, what to pick next, and why a card cannot be played. */
  play: {
    property(color: string | null): string;
    bank(value: number): string;
    passGo: string;
    birthday: string;
    debtCollector: string;
    rent: string;
    slyDeal: string;
    forcedDeal: string;
    dealBreaker: string;
    house: string;
    hotel: string;
    /** Moving a card on my table; `flip` when it changes colour. */
    toNewGroup(color: string, flip: boolean): string;
    toGroup(color: string, size: number, flip: boolean): string;
    pickPayer: string;
    pickSteal: string;
    pickSet: string;
    pickBuild: string;
    pickGive: string;
    pickTake: string;
    gameOver: string;
    notYourTurn: string;
    notNow: string;
    noPlays: string;
    cannot: string;
  };
  /** The action someone has to answer. A null card or colour is not known. */
  ask: {
    rent(who: string, amount: number): string;
    debtCollector(who: string, amount: number): string;
    birthday(who: string, amount: number): string;
    slyDeal(who: string, card: string | null): string;
    forcedDeal(who: string, gives: string | null, takes: string | null): string;
    dealBreaker(who: string, color: string | null): string;
  };
}
