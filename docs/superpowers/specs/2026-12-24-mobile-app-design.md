# Mobile app: design

**Status:** Approved by the user on 2026-12-24. Built; not yet in the stores (plan 4, Tasks 8 and 9). The app is named Deed Rush, in Turkish Tapu Kapmaca.
**Date:** 2026-12-24
**Summary:** A phone version of Deal City for Google Play and the App Store. The first release is an offline game against computer players, with a new table screen made for phones. It lives in this repository as `apps/mobile`, and new feature work moves there. The web game stays as it is.

"Decided" below marks what the user chose in conversation. "Call" marks a choice made in this document, which the user can overturn.

---

## 1. Why

The web game needs two or three people with a shared link. Someone who finds it in a store has nobody to play with, so a store release must be worth opening alone. The web table is also a 1920×1080 stage scaled down to fit, which leaves cards too small on a phone.

## 2. Goals

1. A new player installs the app, taps Play and is in a game against one or two bots within a few taps, with no account and no network.
2. Cards are comfortable to read and play with a thumb (measured in §6).
3. Bots play sensibly and fairly: they never see hidden cards.
4. Leaving the app never loses a game.
5. One codebase produces the Android and iOS apps. Android becomes playable first; an iOS build is tried early.

**Out of scope for the first release:** online rooms, text and voice chat, accounts, ads, purchases, statistics, difficulty levels, push notifications, and layouts designed specially for tablets (tablets get the phone layout, scaled).

**It has failed if** it feels like a website in a frame, if cards are the smallest thing on screen, or if any change to the web game's behaviour slips in with it.

## 3. Approaches

| Approach | For | Against |
|---|---|---|
| **A. New `apps/mobile`, React + Capacitor (picked)** | Reuses the engine, SVG cards, sounds and most of the motion code; one codebase for both stores | Runs in a web view, so animation must be checked on a real mid-range phone |
| B. React Native (Expo) | Native views and feel | Cards, drag and motion are DOM and CSS based and would largely be rewritten |
| C. Wrap the current web app | Least work | Keeps the small desktop stage, and still needs a second player and a server |

Decided: A, with offline play against bots first and online later.

## 4. Structure

```
packages/engine      rules (unchanged)
packages/bot         NEW  chooses a move from one player's view
packages/table-ui    NEW  code shared by web and mobile, moved out of apps/web
apps/web             imports table-ui; otherwise unchanged
apps/mobile          NEW  phone screens, local match, saves, Android and iOS projects
```

**`packages/table-ui`** receives the card faces, avatars, motion engine, audio, and event and choice helpers now under `apps/web/src/{cards,avatars,motion,audio,game}`. Parts tied to the web store or pages (`MotionStage`, `Gallery`) stay in the web app. The move changes no behaviour: the existing web tests and e2e suite must pass with only import paths changed.

**Local match** (in `apps/mobile`) plays the server's part. It owns the `GameState`, applies intents through `applyIntent`, and publishes a `viewFor` view plus events to the screen. The screen only ever receives the human player's view. It talks to the match through a small interface (subscribe, send intent, leave), so an online match can implement the same interface later. `apps/web/src/lab/lab-socket.ts` already does something similar and is a useful reference.

There are no turn or response timers offline (call): nobody is waiting, and phones get interrupted.

## 5. Bots

`chooseIntent(view: GameView, rng): Intent`. Taking a `GameView`, not a `GameState`, means a bot cannot read other hands or the deck.

Rules, in rough priority:

1. Play the winning move when there is one.
2. Complete sets, then extend the sets closest to completion; move wildcards only when that strictly improves the position, so free moves can never loop.
3. Stop the player closest to winning: aim steals and set theft at them.
4. Charge rent when it brings in the most, and add the doubling card when the target can pay.
5. Keep a small bank, so that payments do not cost properties.
6. Pay with bank cards first and break a complete set last.
7. Spend the cancel card on set theft, on losing a card from a nearly complete set, or on large payments; accept small ones.
8. Discard the least useful cards.

If no rule applies, or a chosen move is rejected, the bot falls back to the engine's `autoIntent`, so a game can never hang. Each bot move is preceded by a 1 to 2 second pause and waits for the previous animation to finish.

**Quality bar:** over 400 seeded games against the random player from the engine's fuzz test, the bot wins at least 80% of two-player games, and at least 60% of three-player games against two random players. Every game ends without an illegal move.

## 6. The phone table

Landscape only (call): players can own up to ten colour groups, and they need width. Portrait would give a taller hand but force the groups to scroll.

```
┌──────────────────────────────────────────────────────────┐
│ ☰  (Bora) 5 cards · 7M          (Cleo) 3 cards · 4M      │
│    [red 2/3] [navy 1/2]         [pink 3/3 ★] [sky 1/3]   │
│                                                          │
│    [my red 1/3] [my green 2/3] [my station 2/4]   deck   │
│                                              bank 6M     │
│                                                          │
│      ╭────╮╭────╮╭────╮╭────╮╭────╮        plays ●●○     │
│      │card││card││card││card││card│       [ End turn ]   │
└──────┴────┴┴────┴┴────┴┴────┴┴────┴──────────────────────┘
```

**Sizes** at the reference size of 844×390 CSS px, tested at that size and at 740×360:

| Item | Minimum width at 844×390 | At 740×360 |
|---|---|---|
| Card in my hand | 96 px | 84 px |
| My table cards | 64 px | 56 px |
| Opponents' table cards | 44 px | 40 px |
| Any control | 44×44 px | 44×44 px |

- Hand cards overlap when there are many; every card keeps a strip at least 44 px wide to tap.
- Opponents' groups show the colour, count and current rent in large type. Their full text is one tap away.
- Nothing sits under a notch, rounded corner or the system gesture bar.

**Playing a card:** tap to lift it and see it large with its possible plays as buttons, or drag it onto the table or bank. When a card needs a target, valid targets glow and the rest dims. An action with several uses always asks. End turn asks for confirmation only when plays remain and the hand has something playable (call).

**When a bot acts on me:** the card appears large in the centre with a plain sentence ("Bora wants 5M") and the possible answers. It waits as long as I need.

**Look:** the existing cards, characters and felt colours. The looping background video is replaced by a still image to save battery (call).

Because the look is the user's to judge, the first table deliverable is a playable layout they try on their own phone before animation and polish are built on it.

## 7. The rest of the app

- **Home:** Continue (when a game is saved), Play, How to play, Settings.
- **New game:** one or two opponents; character. The nickname defaults to "You" and can be edited.
- **First game:** short hints at the first moment each matters (three plays a turn, bank or property, paying, the three-set goal). They can be skipped and replayed from How to play. A one-page rules summary is also there.
- **Game over:** the winner, the winning sets, Play again, Home.
- **Settings:** language, sound, motion, reset hints. Motion is the app's own setting, so a system setting never silently removes it; on first launch it follows the system.
- **Android back:** closes the open sheet, then offers to leave to Home. The game stays saved.

**Saving:** the match is written after every accepted move with a format version. On launch, an unreadable or newer save is discarded with a short message, never a crash. If a bot was due to move, it continues after resuming. Sound and bot moves pause in the background.

**Languages:** Turkish and English, chosen from the phone's language and changeable in Settings. `table-ui` takes its text from a dictionary whose default is today's English, so the web app does not change. Card art wraps text by character count (`cards/text.ts`), so tests check every Turkish card against the same limits. Upper-casing uses the Turkish locale (`i` becomes `İ`).

## 8. Names

The rules of a game are generally free to use, but names and artwork are not. The art is already original. **Most action cards, however, still carry the names used by Monopoly Deal** (`Deal Breaker`, `Just Say No`, `Sly Deal`, `Forced Deal`, `Debt Collector`, `It's My Birthday`, `Double The Rent`). The mobile app gives them names of its own. Internal keys do not change. Proposed:

| Internal key | English | Turkish |
|---|---|---|
| `dealBreaker` | Set Raid | Set Baskını |
| `justSayNo` | No Way | Olmaz |
| `slyDeal` | Quick Grab | Kap Kaç |
| `forcedDeal` | Hard Swap | Zorunlu Takas |
| `debtCollector` | Pay Up | Borcunu Öde |
| `birthday` | Party Time | Parti Zamanı |
| `doubleRent` | Rent Boost | Çifte Kira |
| `passGo` | Payday | Maaş Günü |

The app and its listings never mention Monopoly or Hasbro. This lowers the risk of a complaint but does not remove it, and it is not legal advice. "Deal City" is a working title: search both stores and trademark registers before it is used in a listing.

## 9. Android, iOS and the stores

- Capacitor with the `core`, `cli`, `android`, `ios`, `app` (back button, pause and resume) and `preferences` (saves) packages. The target is API 36, which Google Play requires for new apps.
- All assets, fonts included, ship inside the app. The web app loads fonts from Google Fonts; the mobile app must not. The app makes no network requests and asks for no permissions beyond what Capacitor itself needs.
- iOS needs macOS to build. An unsigned simulator build on a rented cloud Mac is tried as soon as Android is playable, to surface problems early. Testing on a real iPhone needs the paid Apple account.
- Prepared here: icon, splash screen, screenshots, Turkish and English listings, privacy policy ("collects nothing") and answers for the data and age-rating forms.
- Done by the user: developer accounts, fees, identity checks, signing-key custody, declarations and the final publish. A personal Google account created after 13 November 2023 must first run a closed test with 12 testers for 14 days in a row.

## 10. Testing

- Bot: tests for each rule in §5, plus the quality bar.
- Local match: a full game, save and resume at every phase, bad saves, and that views never contain hidden cards.
- Table: the size limits in §6, checked in a browser at both sizes.
- Languages: every key exists in both, and every card fits.
- Shared code: the existing web gates stay green after the move.
- By hand on a real Android phone: a full game in each language, interruption by a call, process death, and smoothness.

Tests cover behaviour that can break; no padding.

## 11. Delivery

Four plans, one PR each, in this order:

1. **Core:** `table-ui`, `bot` and the local match. Proven by automated games.
2. **Phone table:** the layout, tried by the user on their phone through the browser, then interaction, motion and sound.
3. **App:** Capacitor Android, saves, home, hints, settings, Turkish, new names. Result: an installable Android app. The iOS simulator build is tried here.
4. **Stores:** icon, listings, policy, signed Android bundle, then TestFlight and the App Store.

## 12. What approval covers

Approving this design also approves:

- the new npm packages: the six Capacitor packages in §9;
- bundling the three typefaces the web game already uses (Bricolage Grotesque, IBM Plex Mono, Kode Mono), after confirming their licences allow it.

Asked separately when needed: installing the JDK and Android SDK on the user's computer, and anything that costs money.

**Open, needed only before plan 4:** the final app name, the permanent application ID (it cannot change after the first upload), and which developer accounts are used.
