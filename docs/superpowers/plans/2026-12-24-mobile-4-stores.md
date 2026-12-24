# Phone App Store Release Implementation Plan (mobile plan 4 of 4)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task (native execution, per CLAUDE.md). Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Everything the two stores need: a signed Android bundle that works, a final name and ID, an icon, a privacy policy, listings with pictures in Turkish and English, and a tested path to TestFlight.

**Architecture:** No new game features. Pictures (icon, listing graphics, screenshots) are drawn from our own SVG cards by one Playwright script, so they can be made again after any change. Signing secrets live outside the repository and only the user sees them. The work in Tasks 1 to 7 is one PR; uploading (Tasks 8 and 9) follows it, at the pace of the user's accounts.

**Tech Stack:** React 19, Vite 8, Vitest 5, Playwright, Capacitor 9, Gradle, GitHub Actions. No new npm packages.

**Spec:** `docs/superpowers/specs/2026-12-24-mobile-app-design.md` (§8, §9 and the plan 4 line of §11)

## Global Constraints

- Branch `feat/mobile-stores`. Never commit on `main`. Never commit with a failing gate.
- The web game does not change: same words, same card back, same name.
- The app makes no request to another host and asks for no permission beyond Capacitor's own `INTERNET`. A link may open the phone's browser, only when tapped.
- No app text, listing, picture or file name in a store says Monopoly, Hasbro, UNO, or a Monopoly Deal card name from spec §8.
- Original art only. `for_table/` is never used or committed.
- Never commit a keystore, a password, an API key or `local.properties`. The repository is public. The agent never asks for, types or prints a password.
- The user makes the accounts, pays, passes identity checks, accepts terms, answers the store declarations and presses publish.
- Tests cover behaviour that can break; no padding. For pictures and texts, run only the affected tests.
- Full gate: `pnpm test && pnpm typecheck && pnpm lint && pnpm build && pnpm e2e`.

## Needs the user's yes

| What | Needed before | Recommendation |
|---|---|---|
| **Name** | Task 2 | `Deed Dash` in English, `Tapu Kapmaca` in Turkish. "Deal City" is free in both stores too, but "Deal" sits close to the game it must keep a distance from |
| **Permanent ID**, for ever after the first upload | Task 2 | `io.github.oplosy.deedcards`: it belongs to the repository's owner and does not contain the name, so the name can still change |
| **A public contact email** | Task 4 | an address made for this game. Both stores and the policy show it to everyone |
| **GitHub Pages** for one page, the privacy policy | Task 4 | yes: both stores require a public address, and it is free |
| **Google Play developer account** (one-time fee) | Task 8 | a personal account; it needs 12 testers for 14 days, so start looking for them early |
| **Apple Developer account** (yearly fee) | Task 9 | after Android's closed test has started |

The name check on 2026-12-24 looked for `Deal City`, `Deed Dash`, `Tapu Kapmaca` and six others in the App Store (US, Turkey, UK) and Google Play (US). None came back as an app's name; a known app, searched the same way, did. A store search is not a trademark search: Task 2 adds one, and it is still not legal advice.

## Decisions

1. **The minified Android build comes first.** It has never been run, and a fault there would change everything after it.
2. **The name has one home per language,** `TEXT.title`. The banknote and card back follow it on the phone; the web keeps its own through the dictionary's default.
3. **iPhone only, not iPad, in the first release.** An iPad still runs it, scaled. Apple lets an app add iPad support later but not remove it, and it would need its own screenshots and testing now.
4. **The policy is in the app as text and on the web as a page,** both from one source per language. Both stores ask for a link in the listing and in the app, and the text must be readable offline.
5. **The audience is 13 and over.** Including children brings in Google's Families rules, and nothing here needs them.
6. **It is a card game without betting.** Money in it is a score that cannot be bought or staked, so simulated gambling is answered "none", with this reason noted for the user.
7. **Free, no ads, no purchases,** as the spec says.
8. **Google Play App Signing holds the app key.** The user keeps only an upload key, which Google can replace if it is lost.
9. **The TestFlight workflow is its own later PR.** It cannot be tested without the Apple account, and untested signing code should not wait on `main`.
10. **A new ID installs as a new app.** The preview app and its saved game stay on the user's phone until they remove it.

## Review Focus

- The minified app loses a Capacitor plugin: saves are silently not written, or back does nothing.
- An old name or ID is left somewhere a player sees it: launcher, recent apps, the card back, a banknote, the web page's title.
- The icon is cut by a round mask, or disappears in Android's one-colour themed icons.
- A listing promises something the app does not do, such as online play.
- A build script prints, copies or commits a signing secret, or a debuggable build reaches the store.

---

### Task 1: A release build that works

**Files:**
- Modify: `apps/mobile/android/app/build.gradle`, `proguard-rules.pro` (only if the check finds a need), `capacitor.config.ts`, `package.json` (script `release`)
- Test: `apps/mobile/test/native.test.ts`

**Interfaces:**
- Produces: `pnpm --filter @deal-city/mobile release`: normal web build, `cap sync android`, `gradlew bundleRelease`. It signs with `%USERPROFILE%\.android\card-game-upload.properties` (`storeFile`, `storePassword`, `keyAlias`, `keyPassword`) when that file exists; without it, the bundle is unsigned and the script says so.
- Produces: `CHECK_BUILD=1` turns on web view debugging in `capacitor.config.ts`, for the emulator check only.

- [ ] **Step 1: Write the failing test:** the Capacitor config has `webContentsDebuggingEnabled: false` normally and `true` only with `CHECK_BUILD=1`. Run it. Expected: FAIL.
- [ ] **Step 2: Implement** the config, the signing block and the script. Expected: PASS, and `BUILD SUCCESSFUL` for `bundleRelease`.
- [ ] **Step 3: Run the minified app.** Build `assembleRelease` with `CHECK_BUILD=1`, sign it with a throwaway key made in the scratchpad, install it on the emulator and run the 20 checks from plan 3. Expected: 20 of 20. If a plugin is missing, add the narrowest keep rule and run again.
- [ ] **Step 4: Inspect the normal bundle:** not debuggable, web view debugging off, target 36 or higher, permissions only `INTERNET` and AndroidX's own receiver. Google Play also expects native libraries to fit 16 KB pages: list the `.so` files; expected none.
- [ ] **Step 5: Commit** `feat(mobile): build a release bundle for Google Play`.

### Task 2: The final name and ID

Needs the user's choice of both.

**Files:**
- Modify: `packages/table-ui/src/words/{types,en}.ts`, `cards/CardBack.tsx`; `apps/mobile/src/words/{en,tr}.ts`, `index.html`, `capacitor.config.ts`; Android `build.gradle`, `strings.xml`, `values-tr/strings.xml` (new), `MainActivity.java` (moves with its package); iOS `project.pbxproj`, `Info.plist`, `{en,tr}.lproj/InfoPlist.strings` (new); `.github/workflows/ios-simulator.yml`
- Test: `apps/web/test/card-faces.test.tsx`, `apps/mobile/test/words.test.tsx`, `apps/e2e/mobile/words.spec.ts`

**Interfaces:**
- Produces: `WORDS.card.backLines: readonly [string, string]`, default `['DEAL', 'CITY']`.

- [ ] **Step 1: Search the name** in the public trademark databases of Turkey (TÜRKPATENT), the EU (EUIPO) and the US (USPTO), for games and software. Show the user anything close before going on. If a database needs a sign-in or a robot check, give the user the address instead.
- [ ] **Step 2: Write the failing tests:** the web's card back still reads `DEAL` / `CITY`; the phone's reads the chosen name in each language; no string in either phone dictionary matches `/deal city/i`. Run them. Expected: FAIL.
- [ ] **Step 3: Change the name and ID** everywhere the file list names. Expected: PASS, and `git grep -n "dev.dealcity\|Deal City" apps/mobile .github` finds only comments and package names a player never sees.
- [ ] **Step 4: Measure the card back** in the browser with the check `words.spec.ts` uses for the other cards: both lines stay inside the oval in both languages.
- [ ] **Step 5: Check on the emulator** that the launcher shows the right name with the phone in English and in Turkish.
- [ ] **Step 6: Commit** `feat(mobile): give the app its final name and ID`.

### Task 3: Icon and launch screen

**Files:**
- Create: `apps/mobile/store/art/icon.svg`, `apps/mobile/store/render.mjs`
- Modify: Android `mipmap-*`, `ic_launcher.xml` (adds `monochrome`), `drawable/`, `values/`; iOS `AppIcon.appiconset`, `LaunchScreen.storyboard`

**Interfaces:**
- Produces: `node apps/mobile/store/render.mjs icons` writes every icon size from `icon.svg`, using the Chrome that Playwright already drives.

- [ ] **Step 1: Draw three icons** from our own card shapes and colours, with no lettering, since the name differs by language. Show each at 512 px and at 48 px, in a circle, a rounded square and Android's one-colour theme.
- [ ] **Step 2: Stop.** Give the user the three on one page, with a recommendation. They choose.
- [ ] **Step 3: Render the chosen icon:** Android adaptive layers with everything that matters inside the middle 66 of 108 dp; 512×512 for Google Play; 1024×1024 without transparency for Apple. The script fails if a size or the transparency is wrong.
- [ ] **Step 4: Put it on the launch screen** over `#0b2147`, on both systems.
- [ ] **Step 5: Look at** the icon on the emulator's home screen, in recent apps and at launch. **Commit** `feat(mobile): add the icon and launch screen`.

### Task 4: Privacy policy

Needs the contact email and the yes for GitHub Pages.

**Files:**
- Create: `apps/mobile/src/words/privacy.ts`, `src/screens/Privacy.tsx`, `apps/mobile/store/site.mjs`, `.github/workflows/pages.yml`
- Modify: `src/screens/Settings.tsx`, `src/words/{en,tr}.ts`, `App.tsx`
- Test: `apps/mobile/test/home.test.tsx`

**Interfaces:**
- Produces: `PRIVACY: Record<Language, { title: string; updated: string; paragraphs: string[] }>`, `PRIVACY_URL`, `CONTACT_EMAIL`. `site.mjs` writes one static page with both languages from `PRIVACY`.

The policy says only what is true: the app has no account, ads, tracking or purchases and sends nothing; the name, settings and saved game stay on the phone and go when the app is removed; the stores may collect their own statistics under their own policies; how to write to us; the date.

- [ ] **Step 1: Check the claims against the code:** search the built app for network calls and third-party addresses, and list what is stored. Correct the text if anything differs.
- [ ] **Step 2: Write the failing tests:** Settings opens the policy in the chosen language; back returns to Settings; the web link opens outside the app. Run them. Expected: FAIL. Build it. Expected: PASS.
- [ ] **Step 3: Add the Pages workflow.** It publishes only the generated page, never `docs/`, and runs only on `main` or by hand.
- [ ] **Step 4: Check on the emulator** in flight mode: the policy text is readable, and tapping the link leaves the game safe. **Commit** `feat(mobile): add the privacy policy`.

The page goes live only after the PR is merged and the user has turned Pages on; then open it and check it.

### Task 5: Listings

**Files:**
- Create: `apps/mobile/store/listing/{en,tr}.md`, `apps/mobile/store/forms.md`, `apps/mobile/store/shots/`
- Modify: `apps/mobile/store/render.mjs`, `apps/mobile/src/scenes.ts` (only if a picture needs a new table)

**Interfaces:**
- Produces: `render.mjs shots` and `render.mjs feature`; `render.mjs check` fails on a wrong size, a text over its limit, or a forbidden name.

| Item | Limit |
|---|---|
| Google name, short and full description | 30, 80 and 4000 characters |
| Apple name, subtitle, keywords, description | 30, 30, 100 and 4000 characters |
| Google phone screenshots | 1920×1080, six per language (Google takes 2 to 8) |
| Google feature graphic | 1024×500, no transparency, one per language |
| Apple iPhone screenshots | 2868×1320 and 2622×1206, the same six |

The six pictures: my turn with a full hand, a card lifted with its choices, being attacked, paying, a completed set, winning. They show the real app with no added frames or claims.

- [ ] **Step 1: Write `render.mjs check`,** run it on the empty folder and see it fail.
- [ ] **Step 2: Write the texts.** Each says plainly: offline, one or two computer opponents, no account, no ads, English and Turkish. Nothing about online play.
- [ ] **Step 3: Make the pictures** in both languages, look at every one, and run the check. Expected: PASS.
- [ ] **Step 4: Write `forms.md`:** each question the stores ask (data safety and app privacy, ads, content rating, audience, app access, export compliance) with the suggested answer, why it is true, and where in the code. The user gives the answers in the store themselves. Read the current questions on the stores' help pages first.
- [ ] **Step 5: Stop.** Give the user the listings and pictures on one page, to correct the words and choose the order. Then **commit** `docs(mobile): add the store listings`.

### Task 6: The iPhone app, checked further

**Files:**
- Modify: iOS `project.pbxproj` (`TARGETED_DEVICE_FAMILY = 1`), `Info.plist` (`ITSAppUsesNonExemptEncryption = false`, iPad entries removed), `.github/workflows/ios-simulator.yml`, `apps/e2e/playwright.mobile.config.ts`

- [ ] **Step 1: Take the picture twice,** started in English and in Turkish (`simctl launch … -AppleLanguages "(tr)"`), and upload both.
- [ ] **Step 2: Play it in Apple's browser engine.** A `webkit` project in the phone config runs the `table` checks; the workflow installs WebKit on GitHub's Mac, not on the user's computer. Chrome stays the default for `pnpm e2e`.
- [ ] **Step 3: Commit** `test(mobile): play the phone table in Apple's browser engine`. The first run is on the PR; fix what it finds there, each fault with a failing check first.

This still does not replace a real iPhone: touch, sound and saving are tried in Task 9.

### Task 7: Documents, review, PR

- [ ] **Step 1: Update** `CLAUDE.md` (the `release` script, `store/`), `docs/superpowers/README.md` and the spec's status. Write `apps/mobile/store/RELEASE.md`: how to raise the version, build, sign and upload, step by step for the user.
- [ ] **Step 2: Run the full gate** and the emulator checks on the final minified build.
- [ ] **Step 3: One fresh reviewer** on the most capable model reviews the whole branch with this plan's Review Focus and the ledger's rulings. Fix Critical and Important findings test-first, in one pass, and run the full gate again.
- [ ] **Step 4: Report** the results, the rulings and what is left, and ask about pushing and opening the PR.

### Task 8: Google Play (after the merge, with the user)

- [ ] **Step 1: The user opens the developer account** and passes the identity check. Google decides how long that takes.
- [ ] **Step 2: The user makes the upload key** with the command in `RELEASE.md`, typing the password in their own terminal, and keeps a copy of the key and password somewhere safe outside this computer.
- [ ] **Step 3: Build the signed bundle** and check its certificate against the key's fingerprint.
- [ ] **Step 4: The user uploads it** to internal testing first and installs it from Google Play. One full game in each language.
- [ ] **Step 5: Closed test.** A personal account needs at least 12 testers who stay in for 14 days in a row. Faults they report are fixed on their own branches, test-first.
- [ ] **Step 6: The user applies for production** and publishes.

### Task 9: TestFlight and the App Store (after the user's Apple account)

- [ ] **Step 1: Add a signed build workflow** on its own branch and PR. It is started by hand only, never by a pull request, and builds with Xcode 26 or newer, which Apple requires. Its first step is `node store/site.mjs`, which refuses to run without a contact address.
- [ ] **Step 2: The user creates** the app record and an App Store Connect API key, and stores the key in the repository's secrets themselves.
- [ ] **Step 3: Upload to TestFlight.** On a real iPhone: a full game in each language, sound, a call in the middle, the app closed during a payment.
- [ ] **Step 4: Send it for review.** Apple may ask how it differs from a website or from similar games. The notes for the reviewer say what is ours: offline opponents, original art, and card names and hints of its own. If the build uses the iOS 27.1 SDK or later, Apple asks for iPhone Duo pictures from April 2027.

---

## Sources checked on 2026-12-24

- Closed test: https://support.google.com/googleplay/android-developer/answer/14151465
- Target API level: https://support.google.com/googleplay/android-developer/answer/11926878
- Google Play pictures: https://support.google.com/googleplay/android-developer/answer/9866151
- Policy link in the listing and in the app: https://support.google.com/googleplay/android-developer/answer/9859455
- Apple screenshots: https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications
- Apple's Xcode requirement: https://developer.apple.com/news/upcoming-requirements/
- Apple's review rules (4.1, 4.2, 5.1.1): https://developer.apple.com/app-store/review/guidelines/

The character limits, the 16 KB page rule and the age-rating questions were not confirmed on these pages. Tasks 1 and 5 check them again before they are relied on.
