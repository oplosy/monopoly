# Store questions and suggested answers

Checked against the stores' help pages on 2026-12-24. The account's owner gives these answers and is responsible for them. If the app changes, check them again.

| Question | Answer | Why it is true |
|---|---|---|
| **Google: Data safety.** Does the app collect or share user data? | No | The app sends nothing. The name, settings and saved game stay on the phone (`src/store.ts`). Google does not count data that is only used on the phone, but still wants the form and a policy link. |
| **Apple: App Privacy.** Do you collect data? | No, "Data Not Collected" | As above. Apple does not count data that stays on the device. |
| **Ads** | No | No advertising code is in the app. |
| **Advertising ID** | Not used | The permission is not in the app. |
| **App access.** Is any part behind a login? | No, all of it is open | There is no account. |
| **Target audience (Google)** | 13–15, 16–17, 18 and over | A younger group brings in Google's Families rules. |
| **Could the listing appeal to children by accident?** | Answer from the listing as it is | The characters are drawn animals. Tell Google so if it asks. |
| **Category** | Game, Card | |
| **Violence, sex, language, drugs, horror** | None | |
| **Gambling with real money** | No | |
| **Simulated gambling** | None | Nobody stakes anything on chance. The money on the cards is a score inside one game: it cannot be bought, won, kept or taken out. |
| **Loot boxes, purchases** | None | Nothing is for sale. |
| **Users talk to each other, or share content or location** | No | The opponents are the computer. |
| **Contests, medical content, web browsing** | No | The only links are on the privacy page: the policy on the web and the contact address, opened by the phone's own apps. |
| **Government, news, health or finance app** | No | |
| **Apple: encryption** | None that needs a declaration | `ITSAppUsesNonExemptEncryption` is false in `Info.plist`: the app has no encryption of its own. |
| **Apple: content rights.** Third-party content? | Yes, with the rights to use it | The effects are Kenney's CC0 sounds, the tunes are made in our own code, and the typefaces are under the Open Font License (`CREDITS.md`). All pictures are drawn in code (`store/art/`, `packages/table-ui`). |
| **Price and countries** | Free, everywhere | The owner's choice. In the EU both stores also ask whether you act as a trader. |

## Notes for Apple's reviewer

> This is an offline card game against computer opponents. There is no account and no network use: every feature works in flight mode. To see the game, tap Play, then Start. The rules engine, computer opponents, artwork, card names and hints were made for this app. It runs landscape only.
