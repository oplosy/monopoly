# Phone Table Implementation Plan (mobile plan 2 of 4)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task (native execution, per CLAUDE.md). Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A full game against one or two bots, played by thumb on a phone-sized table that opens in the phone's browser.

**Architecture:** `apps/mobile` becomes a Vite and React app. Its table is new, but what a tap or a drop *means* comes from the web table's existing logic, which moves to `packages/table-ui/src/play`. The animation host moves to `table-ui` too, and the phone feeds it from the local match. Work stops after Task 3 for the user to try the layout on their own phone.

**Tech Stack:** React 19, Vite 8, Vitest 5 with Testing Library, Playwright (`channel: 'chrome'`).

**Spec:** `docs/superpowers/specs/2026-12-24-mobile-app-design.md` (§6, plus the game-over screen in §7)

## Global Constraints

- Branch `feat/mobile-table`. Never commit on `main`. Never commit with a failing gate.
- The web game's behaviour does not change. Its tests change only in import and file paths.
- No package that is not already in `pnpm-lock.yaml`. The phone app does not use `motion` or `react-router`.
- Card widths at 844×390: hand at least 96 px, my table at least 64, opponents at least 44. At 740×360: 84, 56, 40.
- Every control is at least 44×44 px. Every hand card keeps a strip at least 44 px wide to tap.
- Nothing sits under a notch, rounded corner or gesture bar.
- The phone app makes no request to another host. No turn or response timers.
- All words the phone screens add live in `apps/mobile/src/text.ts`, in English. Turkish and the new card names are plan 3.
- Tests cover behaviour that can break; no padding. While tuning looks, run only the affected tests.
- Full gate: `pnpm test && pnpm typecheck && pnpm lint && pnpm build && pnpm e2e`.

## Decisions

1. **One scale.** `scale = min(height / 390, width / 800)`. Card widths are 96, 64 and 44 times it. A phone browser with its address bar showing is shorter than 360 px, so there everything shrinks together instead of overlapping.
2. **One tile per colour group.** A tile shows the group's top card with its count (`2/3`) and current rent in large type. Tapping it opens the group's cards large. Tapping a bank or an opponent's name opens everything they have on the table.
3. **Rows that run out of room.** My groups overlap down to a 44 px strip, then scroll sideways. Opponents' tiles never overlap; they scroll.
4. **Right column, 120 px:** deck and discard, my bank, plays left, End turn.
5. **Paying uses a sheet,** not small table cards: everything I can pay with, large, with the engine's `autoPayment` already picked.
6. **The background** is the web game's `bg_poster.jpg`, zoomed until the felt fills the screen.
7. **No outdoor ambience** on the phone, to save battery. All other sounds stay.
8. **Test scenes** (a crowded table, a payment and so on) load only in builds made with `vite build --mode scenes` (`import.meta.env.MODE`). A normal build does not contain them.

## Review Focus

1. The hand holds 12 cards, the most possible, on the smallest screen with a notch: every card can still be tapped, and none sits under End turn. (Task 2)
2. The browser's address bar takes height, or the phone is held upright: the table shrinks, or asks to be turned; it never overlaps. (Task 2)
3. A double tap on a play, Pay or End turn: one move is sent. (Task 3)
4. A bot's move arrives while a play sheet is open or a card is being dragged: no stale choice can be sent, and the card returns to the hand. (Tasks 3 and 4)
5. A bot moves while its previous move is still animating: it waits. Today `whenIdle` is called before the screen hears of the move, so a plain check would find the table idle. (Task 5)

## Files

| Path | Responsibility |
|---|---|
| `packages/table-ui/src/play/` | Moved from web: `interaction`, `resolve`, `drop`, `play-flow`, `selection`, `narration` |
| `packages/table-ui/src/motion/StageHost.tsx` | The animation host, taken out of web's `MotionStage` |
| `apps/mobile/index.html`, `vite.config.ts`, `src/main.tsx`, `src/App.tsx` | The app; start and game-over screens |
| `apps/mobile/src/table/sizes.ts` | Scale, card widths and row steps (pure) |
| `apps/mobile/src/table/PhoneTable.tsx` | The whole table and its state |
| `apps/mobile/src/table/{Opponent,GroupTile,MyGroups,Hand,SideColumn}.tsx` | Its parts |
| `apps/mobile/src/table/sheets/` | `Sheet`, `PlaySheet`, `GroupSheet`, `PaySheet`, `ActionSheet`, `MenuSheet` |
| `apps/mobile/src/table/hand-drag.tsx` | Dragging a card with a finger |
| `apps/mobile/src/table/PhoneStage.tsx`, `idle-gate.ts` | Animation and sound; bots wait for them |
| `apps/mobile/src/scenes.ts` | Test scenes |
| `apps/e2e/playwright.mobile.config.ts`, `apps/e2e/mobile/` | Checks in a phone-sized browser |

---

### Task 1: Share the play logic and the animation host

**Files:**
- Move with `git mv`: `apps/web/src/tabletop/{interaction,resolve,drop,play-flow,selection,narration}.ts` to `packages/table-ui/src/play/`
- Create: `packages/table-ui/src/play/index.ts`, `packages/table-ui/src/motion/StageHost.tsx`
- Modify: `packages/table-ui/package.json` (export `./play`), `apps/web/src/tabletop/MotionStage.tsx`, imports in web source and tests

**Interfaces:**
- Produces: `@deal-city/table-ui/play`, every export under its current name, plus `LogEntry { id: number; event: GameEvent }`, which the web store re-exports.
- Produces: `StageHost({ source, children }: { source: StageSource; children: ReactNode })` with `StageSource { get(): GameStatePayload | null; subscribe(listener: () => void): () => void }`.

- [ ] **Step 1: Move the six files** and update imports. Inside the package, import individual files, never an index.
- [ ] **Step 2: Extract `StageHost`.** It takes everything in `MotionStage` except the store. `MotionStage` keeps its name and passes a source built from the store, which notifies only when `game` changes.
- [ ] **Step 3: Verify** with the full gate. Expected: web 637 and e2e 54, all passing, with only paths changed in the tests.
- [ ] **Step 4: Commit** `refactor: share play logic and animation host`

### Task 2: The phone table, to look at

**Files:**
- Create: the app files, `sizes.ts`, `PhoneTable.tsx`, its parts, `scenes.ts`, `table.css`, `text.ts`
- Create: `apps/mobile/public/table.jpg` (a copy of web's `bg_poster.jpg`), `apps/mobile/public/fonts/`
- Create: `apps/e2e/playwright.mobile.config.ts`, `apps/e2e/mobile/layout.spec.ts`
- Test: `apps/mobile/test/sizes.test.ts`
- Modify: `apps/mobile/package.json` and `tsconfig.json`, `apps/e2e/package.json`, root `package.json`, `CREDITS.md`, `eslint.config.js` (the protocol rule covers `apps/mobile/src`)

**Interfaces:**
- Consumes: `createLocalMatch`, `randomSeed`, `MatchUpdate` (plan 1).
- Produces: `tableSizes(width: number, height: number): { scale: number; hand: number; mine: number; theirs: number }`
- Produces: `rowStep(count: number, cardW: number, room: number, opts: { gap: number; minStrip: number }): { step: number; scrolls: boolean }`
- Produces: `PhoneTable({ update, onSend, onNewGame }: { update: MatchUpdate; onSend(intent: Intent): Promise<SendResult>; onNewGame(bots: 1 | 2): void })`
- Produces: `scene(name: SceneName): SavedMatch`, with `SceneName = 'start' | 'crowded' | 'pay' | 'attacked' | 'rent' | 'steal' | 'discard' | 'won'`, chosen by `?scene=`.

- [ ] **Step 1: Set up the app.** Dependencies use the exact ranges in `apps/web/package.json`: `react`, `react-dom`, `table-ui`, `protocol`; dev: `vite`, `@vitejs/plugin-react`, `jsdom`, Testing Library, React types. Scripts: `dev`, `build` (`vite build`), `phone` (`vite build --mode scenes`, then `vite preview --host --port 5180`). Root `build` also builds mobile. The viewport meta is `width=device-width, initial-scale=1, viewport-fit=cover`. Check that `pnpm-lock.yaml` gains no new versions.
- [ ] **Step 2: Add the fonts.** Bricolage Grotesque (400–800), IBM Plex Mono (500, 700) and Kode Mono (700) as woff2, in the `latin` and `latin-ext` subsets (Turkish needs both), from Google Fonts. Read each licence first and commit it beside the files; stop and ask if one is not the SIL Open Font License. Record them in `CREDITS.md`.
- [ ] **Step 3: Write the failing size tests.**
  - `tableSizes(844, 390)` gives 96, 64, 44. `tableSizes(740, 360)` gives at least 84, 56, 40. `tableSizes(740, 300)` is smaller in all three.
  - `rowStep(12, 96, 630, { gap: 6, minStrip: 44 })`: step at least 44, no scrolling, and `11 * step + 96 <= 630`.
  - `rowStep(3, 96, 630, …)`: step 102, so cards lie side by side.
  - `rowStep(20, 64, 600, …)`: step 44, and it scrolls.
- [ ] **Step 4: Run them.** `pnpm --filter @deal-city/mobile test`. Expected: FAIL, module not found. Implement `sizes.ts`. Expected: PASS.
- [ ] **Step 5: Write the failing browser checks** in `layout.spec.ts`, with touch enabled, on the `crowded` scene (12 cards in hand, two opponents, 7 groups for me and 6 for each of them, with a hotel, wildcards and a full bank). Playwright runs against `vite preview` of a scenes build on port 3200. `pnpm e2e` runs the web and phone configurations one after the other. Check at 844×390 and 740×360:
  - card widths meet the limits in Global Constraints;
  - `elementFromPoint` 22 px inside each hand card's left edge finds that card;
  - every button is at least 44×44 px, except hand cards, which the strip rule covers;
  - the hand, my groups, the opponents and the right column do not overlap, and nothing leaves the screen;
  - with `--safe-left: 47px; --safe-right: 47px; --safe-bottom: 21px` set on the root, all of this still holds at 844×390, and with `--safe-left: 30px` at 740×360;
  - at 740×300 nothing overlaps; at 390×844 only the "Turn your phone" message shows;
  - the page requests nothing from another host.
- [ ] **Step 6: Build the table** to pass them, following the sketch in spec §6. CSS reads the safe area through `--safe-*` variables, which default to `env(safe-area-inset-*)`. Sheets do not open yet. Look at every scene at both sizes and fix what looks wrong.
- [ ] **Step 7: Run the full gate,** then commit `feat(mobile): lay out the phone table`

### Task 3: Play a whole game by tapping

**Files:**
- Create: `apps/mobile/src/table/sheets/*`, `apps/e2e/mobile/play.spec.ts`
- Modify: `App.tsx`, `PhoneTable.tsx` and its parts, `apps/mobile/src/match/local-match.ts`
- Test: `apps/mobile/test/table.test.tsx`, `apps/mobile/test/local-match.test.ts`

**Interfaces:**
- Consumes: `resolveInteraction`, `startOption`, `useKeyedSelection`, `useNarration`, `Aim`, `Selection` from `@deal-city/table-ui/play`; `playOptions`, `moveOptions`, `myRole`, `describeAction`, `rentColors`, `rentTargets`, `maxDoubles`, `findRent` from `@deal-city/table-ui/game`.
- Produces: `Sheet({ label, onClose, children })`. Without `onClose` it cannot be dismissed.

- [ ] **Step 1: Write the failing table tests** in jsdom, on a real `LocalMatch` built from a scene, so every accepted move is the engine's.
  - Tapping a hand card opens it large with its plays as buttons. Tapping outside closes it and sends nothing.
  - A two-colour wildcard asks for its colour. Rent asks for the colour, the player and the doubling, and shows the total.
  - `steal`: after choosing the steal, only valid tiles glow. Tapping a tile with one valid card takes it; with several, its sheet opens to pick one. Cancel leaves the hand unchanged.
  - A forced swap asks for my card first, then theirs.
  - Tapping my group shows its cards; a wildcard there offers its free moves, and flipping it uses no play.
  - `attacked`: the action card is shown large with "Bora wants 5M" and the answers. It cannot be dismissed. Without a cancel card, only Accept shows.
  - A bot cancels my action: I can cancel back or let it go.
  - `pay`: the sheet opens with `autoPayment` picked. Pay is disabled below the amount, unless everything is picked. Overpaying is stated.
  - `discard`: exactly the required number can be picked, in the hand itself.
  - End turn asks first only when plays remain and a hand card can be played.
  - Two taps on a play in the same frame send one intent.
  - A new `view.version` closes an open play or aim. Payment picks survive it.
  - `won`: shows the winner, the winning sets and Play again.
- [ ] **Step 2: Run them.** Expected: FAIL, because no sheet opens.
- [ ] **Step 3: Implement.** `PlaySheet` puts the card at 80% of the screen height on the left and the plays on the right. `MenuSheet` (☰) offers a new game with one or two opponents. The start screen has the same two buttons; tapping one also asks for full screen and landscape lock where the browser allows it, and carries on where it does not. A hidden page calls `match.pause()`, a visible one `match.resume()`.
- [ ] **Step 4: Fix the order of updates** (deferred from plan 1). Failing test: with two listeners where the first sends a move from inside its update, the second still receives versions in rising order; after `leave()` inside an update, no listener is called again. Queue updates in `accept`.
- [ ] **Step 5: Write `play.spec.ts`:** on a fixed seed at 740×360, a script plays by tapping whatever the table offers until someone wins. No page error, and no element outside the screen on the way. Scenes builds accept `?seed=` and `?fast=1`, which shortens the bots' pause to 50 ms.
- [ ] **Step 6: Run the full gate,** then commit `feat(mobile): play a whole game by tapping`

### Checkpoint: the user tries it on their phone

**Stop here and wait for the user.** Start `pnpm --filter @deal-city/mobile phone`, check that the page answers on this computer's Wi-Fi address, and give the user that address. Windows may ask to allow Node through the firewall; the user decides that. If the phone cannot connect, offer the Cloudflare quick tunnel and say that its address is public while it runs.

Ask about card size, reach, and what is hard to read. Fix what they report, running only the affected tests, and commit as `style(mobile): …`. Start Task 4 only after they accept the layout. Animation, sound and dragging are missing at this point: tell them so.

### Task 4: Drag a card

**Files:**
- Create: `apps/mobile/src/table/hand-drag.tsx`
- Modify: `PhoneTable.tsx`, `Hand.tsx`, `MyGroups.tsx`, `SideColumn.tsx`, `Opponent.tsx`
- Test: `apps/mobile/test/drag.test.tsx`, `apps/e2e/mobile/play.spec.ts`

**Interfaces:**
- Produces: `phoneDrop(legal: readonly Intent[], card: string, zone: string | null, view: GameView): DropResult`. Zones are `bank`, `table` and `player:<id>`. `bank` and `player:` go to `resolveDrop`. `table` covers every play of the card except banking.
- Produces: `useHandDrag({ enabled, onDrop }): HandDrag`.

- [ ] **Step 1: Write the failing tests.**
  - A property dropped on `table` is sent. A wildcard with two colours, or any card with more than one play there, gives `choose` and opens `PlaySheet` at that choice.
  - A steal dropped on `player:bora` with two valid cards opens the choice among Bora's cards only.
  - Money dropped on `table` gives `none`: only `bank` takes it.
  - A finger that moves less than 10 px is a tap. A drag never also opens the sheet.
  - A drop outside every zone, a second finger, `pointercancel`, or a new `view.version` puts the card back and sends nothing.
- [ ] **Step 2: Run them.** Expected: FAIL. Implement with pointer events and `touch-action: none` on hand cards. The dragged card is drawn 60 px above the finger, so the thumb does not cover it. Valid zones light up.
- [ ] **Step 3: Add a touch drag** to `play.spec.ts`: a money card dragged to the bank lands there.
- [ ] **Step 4: Run the full gate,** then commit `feat(mobile): drag cards onto the table`

### Task 5: Motion and sound

**Files:**
- Create: `apps/mobile/src/table/PhoneStage.tsx`, `idle-gate.ts`, `apps/mobile/public/sounds/` (a copy of web's, 277 KB)
- Modify: `PhoneTable.tsx` and its parts (anchors), `App.tsx`, `MenuSheet.tsx`
- Test: `apps/mobile/test/motion.test.tsx`, `apps/e2e/mobile/motion.spec.ts`

**Interfaces:**
- Consumes: `StageHost`, `useStaged`, `useAnchor`, `useHidden`, `CountUp`, `useLanded` from `@deal-city/table-ui/motion`; `AudioProvider` from `@deal-city/table-ui/audio`.
- Produces: `createIdleGate(): { attach(stage: Stage): () => void; whenIdle(): Promise<void> }`

- [ ] **Step 1: Write the failing tests** with `animate` stubbed and fake timers.
  - A bot's move that starts a flight: its next move comes only after the flight ends **and** then its pause. `whenIdle` must therefore look at the stage after the update has been delivered, not when it is called.
  - With no stage attached, or once the stage is snapped, `whenIdle` resolves, so a bot can never hang.
  - While cards fly, my taps send nothing. With animations off, they work at once.
  - A stolen card flies from its opponent's tile, a drawn card from the deck, and a paid card to the receiver's bank or tile.
- [ ] **Step 2: Implement.** `PhoneStage` feeds `StageHost` from the match; `deadlines` is a constant without timers. Register the anchors `planner.ts` uses: `card:`, `hand:`, `bank:`, `group:`, `tableau:`, `seat:`, `deck`, `discard`, `center`. A card lying under a tile's top card has no element of its own, so its flight uses `group:`. A dropped card flies from where it was let go.
- [ ] **Step 3: Add sound.** `MenuSheet` gains sound and animation switches. Extend web's `sound-files.test.ts` to check that the phone's folder has every file too.
- [ ] **Step 4: Check smoothness** in `motion.spec.ts`: with the CPU slowed four times, a Deal Breaker of three cards and a payment of five play with no more than 10% of frames over 34 ms. This catches gross problems only; the real check is the user's phone. If it fails, remove the drop shadows from cards in flight first.
- [ ] **Step 5: Run the full gate,** then commit `feat(mobile): animate the table and add sound`

### Task 6: Second phone check, documents and review

- [ ] **Step 1:** Update `CLAUDE.md` (what `apps/mobile` holds, the `phone` command, the new e2e configuration) and `docs/superpowers/README.md`.
- [ ] **Step 2:** One fresh reviewer on the most capable model reviews the whole branch with this plan's Review Focus and the ledger's rulings. Fix Critical and Important findings test-first, in one pass.
- [ ] **Step 3:** Run the full gate and commit `docs: describe the phone table`.
- [ ] **Step 4:** Start the phone build again and give the user the address, to check smoothness, sound and dragging. Report the results, the rulings and what is left.

## Left for plan 3

Saving to the phone and Continue, Home, character and nickname, hints, How to play, Turkish, the new card names, the system's motion setting on first launch, the Android back button, and the Capacitor project. Until then, reloading the page loses the game. Hand-edited saves that make a player their own target (deferred from plan 1) are also fixed there, with storage.
