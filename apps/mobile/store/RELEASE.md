# Releasing the phone app

Commands are for PowerShell, from the repository's root. Only the owner of the accounts does the steps marked **You**. Passwords never go into the repository or into a chat.

## Once: the tools

The build needs JDK 21 and the Android SDK. Tell Windows where they are, with your own folders, then **open a new terminal**:

```powershell
setx JAVA_HOME "$HOME\android-dev\jdk"
```

```powershell
setx ANDROID_HOME "$HOME\android-dev\sdk"
```

## Once: the upload key (You)

Google signs the app that players install. This key only proves that an upload comes from you, and Google can replace it if it is lost.

1. Make the key. It asks for a password and your name. Use only English letters and digits in the password: the file in step 2 cannot hold others.

   ```powershell
   & "$env:JAVA_HOME\bin\keytool.exe" -genkeypair -v -keystore "$HOME\.android\card-game-upload.jks" -alias upload -keyalg RSA -keysize 4096 -validity 10000
   ```

2. Make the file `card-game-upload.properties` in the `.android` folder of your user folder, with these four lines. Use forward slashes in the path. In Notepad choose "All files" when saving, or it becomes `card-game-upload.properties.txt` and is not found.

   ```
   storeFile=C:/Users/YOU/.android/card-game-upload.jks
   storePassword=...
   keyAlias=upload
   keyPassword=...
   ```

   With the key type `keytool` makes, both passwords are the same.
3. Copy the key and its password somewhere safe outside this computer.

## Once: the privacy page

The stores need its public address, `PRIVACY_URL` in `src/words/privacy.ts`. The page lives in its own repository, `oplosy/deedcards`, so that the address carries no other game's name.

1. Set `CONTACT_EMAIL` in `src/words/privacy.ts`. The release build and the listing check refuse to run without it.
2. `node apps/mobile/store/site.mjs` writes `apps/mobile/store/site/index.html`. Put it in that repository as `index.html`.
3. In that repository's settings, turn on Pages for the `main` branch. Open the address and read it.

When the policy's text changes, change its date too, and do step 2 again.

## Every release

1. Raise the version in `apps/mobile/android/app/build.gradle`: `versionCode` by one, always, and `versionName` as players see it. In `apps/mobile/ios/App/App.xcodeproj/project.pbxproj`, change `CURRENT_PROJECT_VERSION` and `MARKETING_VERSION` to match.
2. Run the full gate (`CLAUDE.md`).
3. Draw the pictures and check the listings:

   ```powershell
   pnpm --filter @deal-city/mobile pictures
   ```

   The pictures are in `apps/mobile/store/shots/`, the texts in `store/listing/`, the icon is `store/listing/icon-512.png`.
4. Build the bundle.

   ```powershell
   pnpm --filter @deal-city/mobile release
   ```

   The last lines must say that it is signed with the upload key. The bundle is `apps/mobile/android/app/build/outputs/bundle/release/app-release.aab`.
5. **You:** upload it in Play Console, to internal testing first. Install it from Google Play and play one full game in each language.
6. **You:** move it on to the closed test or to production.

The first time, Play Console also asks the questions answered in `store/forms.md`. A personal account must run a closed test with at least 12 testers for 14 days in a row before it can ask for production.

## iPhone

The app is built and played in Apple's simulator on each pull request. Sending it to TestFlight needs the Apple Developer account and a signed build, which plan 4, Task 9 adds.
