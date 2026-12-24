# Mobile Core Implementation Plan (mobile plan 1 of 4)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task (native execution, per CLAUDE.md). Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A complete Deal City game runs on one device against rule-based bots, with shared table code ready for the phone app to import. No phone screens yet.

**Architecture:** Card, avatar, motion, audio and game helpers move from `apps/web` to a source-only package, `packages/table-ui`, with no behaviour change. `packages/bot` picks a move from a redacted `GameView`. `apps/mobile/src/match` holds the local match, which owns the `GameState` and plays the server's part.

**Tech Stack:** TypeScript 5, React 19, Vitest 5, pnpm 9 workspaces.

**Spec:** `docs/superpowers/specs/2026-12-24-mobile-app-design.md` (§4, §5, the saving part of §7, §10)

## Global Constraints

- Branch `feat/mobile-core`, cut from `docs/mobile-app-design`. Never commit on `main`. Never commit with a failing gate.
- The web game's behaviour does not change. Its tests change only in import and file paths.
- No npm package that is not already in `pnpm-lock.yaml`. The Capacitor packages arrive in plan 3.
- A bot takes a `GameView`, never a `GameState`.
- No turn or response timers offline. Bots wait 1000 to 2000 ms before each move.
- Quality bar, 400 seeded games each: at least 80% wins against one random player, at least 60% against two. No illegal move, no unfinished game.
- Tests cover behaviour that can break; no padding.
- Full gate: `pnpm test && pnpm typecheck && pnpm lint && pnpm build && pnpm e2e`. Run it once before Task 1 to record the baseline.

## Review Focus

1. The player double-taps, or acts while a bot is thinking: only a legal move counts, and the bot decides from the newest state. (Task 4)
2. The app goes to the background while a bot is thinking: nothing moves until it returns, then the bot moves exactly once. (Task 4)
3. Several bots owe an answer at once (birthday, rent on everyone): each answers, and the game goes on. (Task 4)
4. The player leaves during a bot's pause: no move or save happens afterwards. (Task 4)
5. A save is cut short, edited, or written by a newer version: it is refused with a reason and never throws. (Task 5)

## Files

| Path | Responsibility |
|---|---|
| `packages/table-ui/src/{cards,avatars,motion,audio,game}/` | Code moved from `apps/web/src`, one `index.ts` per folder |
| `packages/engine/src/testing.ts` | Gains `randomIntent`, the fuzz test's random player |
| `packages/bot/src/value.ts` | How good a position is |
| `packages/bot/src/choose.ts` | `chooseIntent` |
| `apps/mobile/src/match/types.ts` | The `Match` interface the screens will use |
| `apps/mobile/src/match/local-match.ts` | The offline match |
| `apps/mobile/src/match/save.ts` | Save format and validation |

---

### Task 1: Move the shared table code to `packages/table-ui`

**Files:**
- Create: `packages/table-ui/package.json`, `tsconfig.json`, and `src/{cards,avatars,motion,audio,game}/index.ts`
- Move with `git mv`: everything in `apps/web/src/{cards,avatars,motion,audio,game}`, except the two files below
- Stay in web: `cards/Gallery.tsx` becomes `apps/web/src/pages/Gallery.tsx`; `motion/MotionStage.tsx` becomes `apps/web/src/tabletop/MotionStage.tsx`
- Modify: imports in `apps/web/src`, `apps/web/test` and `apps/e2e`; `apps/web/package.json`; `eslint.config.js`; `Dockerfile`; `pnpm-lock.yaml`

**Interfaces:**
- Produces: the entry points `@deal-city/table-ui/{cards,avatars,motion,audio,game}` and `@deal-city/table-ui/motion/motion.css`. Every export keeps its current name.

- [x] **Step 1: Create the package.** Name `@deal-city/table-ui`, private, `"type": "module"`, `"sideEffects": ["**/*.css"]`, a `typecheck` script (`tsc --noEmit`). Dependencies use the exact ranges in `apps/web/package.json`: engine, protocol, `react`, `canvas-confetti`; dev: `vite`, `typescript`, `@types/react`, `@types/canvas-confetti`. The tsconfig copies `compilerOptions` from `apps/web/tsconfig.app.json`, without `tsBuildInfoFile`. `exports` maps the five folders to their `index.ts`, plus `motion.css`.
- [x] **Step 2: Move the files** with `git mv`, so history follows. Each `index.ts` is `export *` over its folder's modules. Inside the package, keep relative imports to individual files, never through an index.
- [x] **Step 3: Update web.** Add the workspace dependency. App code imports from the five entry points. Tests stay in `apps/web/test`. A `vi.mock` must name the real file (for example `../../../packages/table-ui/src/motion/confetti`), because mocking an index does not affect the package's own relative imports.
- [x] **Step 4: Update the checks that scan paths,** so they do not silently cover less: `motion-css.test.ts` must also walk `packages/table-ui/src`; `controls-css.test.ts` reads `motion.css` from there; the ESLint protocol rule gains `packages/table-ui/src/**/*.{ts,tsx}`.
- [x] **Step 5: Update the Dockerfile:** add `COPY packages/table-ui/package.json packages/table-ui/` to the manifest block. Docker is not started here, so state in the PR that the image was not built.
- [x] **Step 6: Verify.** Run `pnpm install`, then `git diff pnpm-lock.yaml`: only workspace entries, no new package versions. Run the full gate. Expected: the same test counts as the baseline, all passing.
- [x] **Step 7: Commit** `refactor: move shared table code to table-ui`

### Task 2: Share the random player

**Files:**
- Modify: `packages/engine/src/testing.ts`, `packages/engine/test/fuzz.test.ts`

**Interfaces:**
- Produces: `randomIntent(s: GameState, playerId: string, rng: RngState): [Intent, RngState]` from `@deal-city/engine/testing`. It throws when no candidate is legal.

- [x] **Step 1: Move the logic** (the `TIER` table, the shuffle, the 10% coin for `moveProperty`, and the first intent `applyIntent` accepts) out of the first fuzz test, keeping the order of random draws. The fuzz test calls it.
- [x] **Step 2: Verify** `pnpm --filter @deal-city/engine test`. Expected: PASS, with the 0.9 finish-rate assertion unchanged.
- [x] **Step 3: Commit** `test(engine): share the random player`

### Task 3: The bot

**Files:**
- Create: `packages/bot/package.json`, `tsconfig.json`, `src/index.ts`, `src/value.ts`, `src/choose.ts`
- Test: `packages/bot/test/choose.test.ts`, `packages/bot/test/quality.test.ts`
- Modify: `Dockerfile` (manifest line)

**Interfaces:**
- Consumes: `randomIntent`, `makeState` (tests); `legalIntentsForView`, `stateFromView`, `applyIntent`, `autoPayment`, `autoIntent`
- Produces: `chooseIntent(view: GameView, random: () => number): Intent`. `random` returns a number in [0, 1) and only breaks ties. It throws if the view's player has nothing to decide.

**Position value** (`value.ts`, `positionValue(p: PublicPlayer): number`), the sum of:

- a complete group: 100, plus 8 for a house and 8 for a hotel; only the first complete group of a colour counts as complete, a second scores 10;
- an incomplete group: `30 × (cards / setSize)²`, for the best group of its colour; other groups of that colour, and groups made only of any-colour wildcards, score 1;
- the bank: 1 per million up to 10M, 0.3 per million above that.

**Choosing a play.** Score every legal intent; take the highest above 0, otherwise `endTurn`.

| Intent | Score |
|---|---|
| Any that wins now, or wins if not cancelled | infinite |
| `playProperty` | gain in my position + 5 |
| `moveProperty` | gain in my position if above 1, otherwise never |
| `playSlyDeal`, `playForcedDeal`, `playDealBreaker` | my gain + the victim's loss × (1.5 if they have two complete colours, otherwise 0.5), if my gain is above 5, or if it sets back a victim who has two complete colours |
| `playRent`, `playDebtCollector`, `playBirthday` | 2 × what the targets can really pay, minus 3 per card used; never if they can pay nothing |
| `playHouse`, `playHotel` | gain in my position |
| `playPassGo` | 8 |
| `playToBank` | card value × (2 if my bank is below 5M, otherwise 0.5); never for `justSayNo` or `dealBreaker`; −4 for other non-money cards |

When my hand is over 7 cards, every card play gets +4. For steals, compute both positions as if the action succeeds.

**Answering.** Use the cancel card when the action would make the actor win, takes a complete set, costs at least 12 position value, or demands at least 5M that I can pay; otherwise accept. As the actor facing a cancel, answer with my own cancel card under the same limits applied to my gain. Pay with `autoPayment`. Discard the lowest: money by value; property by the position it would add; `dealBreaker` and `justSayNo` last.

- [x] **Step 1: Write failing tests** in `choose.test.ts`. Each builds a state with `makeState`, passes `viewFor(state, 'me')`, and asserts the intent:
  - `plays the property that completes the third set`, although a large rent is available
  - `wins with set theft when it brings the third set`
  - `steals from the player with two complete sets, not the one with none`
  - `asks rent for the colour that collects most`, and `does not ask when nobody can pay`
  - `adds the doubling card only when the target can pay the extra`
  - `never moves a wildcard back and forth`: apply its choices on an otherwise empty turn; it ends the turn within 10 intents
  - `cancels set theft but accepts a 2M birthday`
  - `keeps the cancel card when discarding`
  - `ends the turn when nothing helps`
  - `decides the same whatever the hidden cards are`: two states that differ only in the opponent's hand and deck order give the same intent
- [x] **Step 2: Run** `pnpm --filter @deal-city/bot test`. Expected: FAIL, `chooseIntent` is missing.
- [x] **Step 3: Implement** `value.ts` and `choose.ts` from the rules above.
- [x] **Step 4: Run the same command.** Expected: PASS.
- [x] **Step 5: Write `quality.test.ts`.** 400 two-player games and 400 three-player games, seeds 1 to 400, the bot's seat rotating with the seed, the others using `randomIntent`, at most 3000 steps a game. Assert that every bot intent is accepted by `applyIntent`, every game has a winner, and the win rates are `>= 0.8` and `>= 0.6`. Print both rates. If the test takes longer than a minute, make the bot faster; do not cut the games.
- [x] **Step 6: Run it.** Expected: PASS. If a rate falls short, look at lost games and correct the rule at fault. Record any changed number as a ruling. Never lower the bar without asking the user.
- [x] **Step 7: Commit** `feat(bot): add a rule-based computer player`

### Task 4: The local match

**Files:**
- Create: `apps/mobile/package.json` (`@deal-city/mobile`, with `test` and `typecheck` scripts), `apps/mobile/tsconfig.json` (with the DOM lib), `apps/mobile/src/match/types.ts`, `apps/mobile/src/match/local-match.ts`
- Test: `apps/mobile/test/local-match.test.ts`
- Modify: `Dockerfile` (manifest line)

**Interfaces:**
- Consumes: `chooseIntent`
- Produces:

```ts
export interface MatchSeat { playerId: string; name: string; avatar: number; bot: boolean }
export interface MatchUpdate { view: GameView; events: GameEvent[]; seats: MatchSeat[] }
export type SendResult = { ok: true } | { ok: false; error: string };
/** What a screen needs from any match; an online one can implement it later. */
export interface Match {
  current(): MatchUpdate;                                  // events is empty
  subscribe(listener: (u: MatchUpdate) => void): () => void;
  send(intent: Intent): Promise<SendResult>;
  leave(): void;
}
export interface SavedMatch { format: 1; seats: MatchSeat[]; state: GameState }

export interface LocalMatch extends Match { pause(): void; resume(): void }
export interface LocalMatchOptions {
  from: { seats: MatchSeat[]; seed: number | readonly number[] } | SavedMatch;
  /** Called after every accepted move; null once the game is over. */
  onSave?(save: SavedMatch | null): void;
  /** Resolves when the screen has finished animating. */
  whenIdle?(): Promise<void>;
  random?(): number;                                       // default Math.random
}
export function createLocalMatch(o: LocalMatchOptions): LocalMatch;
/** 8 crypto-random 32-bit words. */
export function randomSeed(): number[];
```

Exactly one seat has `bot: false`; otherwise it throws. After each change the match picks one waiting bot, waits for `whenIdle`, then 1000 + 1000 × `random()` ms, then decides from the state at that moment. If the bot throws or its move is refused, the match applies `autoIntent`. Moves are applied synchronously inside `send`, so a second tap meets the new state.

- [x] **Step 1: Write failing tests** with Vitest fake timers:
  - `plays a whole game to a winner`: the human seat uses `randomIntent` on the last saved state; seeds 1 to 20, two and three players
  - `never shows another hand`: no serialized update contains a card id from a bot's hand, except cards named by that update's own events
  - `waits between 1 and 2 seconds and until the screen is idle`
  - `refuses a move that is not mine to make` while a bot thinks, and the bot still moves
  - `counts a double tap once`
  - `does nothing while paused, then moves once`
  - `lets every bot answer a birthday`
  - `goes silent after leave`: no update, no save
  - `falls back to the automatic move when the bot fails` (mock `@deal-city/bot` to throw)
- [x] **Step 2: Run** `pnpm --filter @deal-city/mobile test`. Expected: FAIL, the module is missing.
- [x] **Step 3: Implement** `types.ts` and `local-match.ts`.
- [x] **Step 4: Run the same command.** Expected: PASS.
- [x] **Step 5: Commit** `feat(mobile): run a match on the device`

### Task 5: Saves

**Files:**
- Create: `apps/mobile/src/match/save.ts`
- Test: `apps/mobile/test/save.test.ts`

**Interfaces:**
- Consumes: `SavedMatch`, `createLocalMatch`
- Produces: `serializeSave(save: SavedMatch): string`; `parseSave(raw: string): { ok: true; save: SavedMatch } | { ok: false; reason: 'unreadable' | 'newer' }`. Writing to the phone's storage comes in plan 3.

`parseSave` checks: valid JSON; `format` (a larger number is `newer`); field types throughout; 2 or 3 seats, one of them human, matching the state's players; every one of the 106 card ids exactly once; and `waitingOn(state)` not empty.

- [x] **Step 1: Write failing tests:**
  - `continues from every phase`: from `play`, `awaitingResponses` (stages respond, counter and pay) and `discard`, save, parse, resume and play to a winner
  - `continues a bot's turn after loading`
  - `gives the same draws after loading`: the same intents on the original and the loaded state give equal states
  - `refuses a damaged save`: a truncated string, `null`, `{}`, a missing card, a duplicated card and an unknown phase all give `unreadable` and do not throw
  - `refuses a newer save`: `format: 2` gives `newer`
- [x] **Step 2: Run** `pnpm --filter @deal-city/mobile test`. Expected: FAIL.
- [x] **Step 3: Implement** `save.ts`.
- [x] **Step 4: Run the full gate.** Expected: PASS.
- [x] **Step 5: Commit** `feat(mobile): save and resume a match`

### Task 6: Documents and review

- [x] **Step 1:** Update `CLAUDE.md` ("The codebase in one breath", and the line saying there is no open work) and `docs/superpowers/README.md` with the three new packages and this plan.
- [x] **Step 2:** One fresh reviewer on the most capable model reviews the whole branch. Fix what it confirms, then run the full gate again.
- [x] **Step 3: Commit** `docs: describe the mobile core packages`
