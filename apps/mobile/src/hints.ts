export const HINT_IDS = ['goal', 'plays', 'bank', 'pay'] as const;
export type HintId = (typeof HINT_IDS)[number];
