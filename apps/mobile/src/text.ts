const cards = (n: number) => `${n} card${n === 1 ? '' : 's'}`;

/** Every sentence the phone screens add. Plan 3 gives it a second language. */
export const TEXT = {
  turnPhone: 'Turn your phone sideways',
  menu: 'Menu',
  opponent: (name: string, hand: number, bank: number) => `${name}: ${cards(hand)} in hand, ${bank}M in the bank`,
  handCount: cards,
  money: (n: number) => `${n}M`,
  group: (whose: string, color: string, have: number, need: number, rent: number) => `${whose} ${color}: ${have} of ${need}, rent ${rent}M`,
  your: 'Your',
  whose: (name: string) => `${name}'s`,
  noProperties: 'No properties yet',
  yourEmptyTable: 'Your properties go here',
  yourTable: 'Your table',
  yourHand: 'Your hand',
  emptyHand: 'Your hand is empty',
  bank: 'Bank',
  yourBank: (n: number) => `Your bank, ${n}M`,
  deck: (n: number) => `Deck, ${cards(n)}`,
  plays: (n: number) => `${n} play${n === 1 ? '' : 's'} left`,
  endTurn: 'End turn',
  yourTurn: 'Your turn',
  theirTurn: (name: string) => `${name}'s turn`,
} satisfies Record<string, string | ((...args: never[]) => string)>;

