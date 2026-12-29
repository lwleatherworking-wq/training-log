# Graft — Android app

A self-contained Android app for tracking exercises, sets and workouts.
Everything runs on the phone: no website, no account, works with no signal.
Your data is stored privately inside the app on your phone.

This folder is the app's source project. It needs building once into an
installable file (`Graft.apk`). Pick one of the two ways below.

---

## Way 1: let GitHub build it for you (no software to install)

1. Sign in at github.com (a free account is fine).
2. Tap **+** (top right), then **New repository**. Name it `training-log`,
   choose **Private** and tap **Create repository**.
3. On the new repository page, click **uploading an existing file**.
   Drag in **everything inside this folder**, including the `.github` folder,
   then click **Commit changes**.
   - On a Mac, the `.github` folder is hidden. Press **Cmd + Shift + .** in
     Finder to show it before dragging.
4. Open the **Actions** tab. A build called "Build Android app" starts by
   itself and takes about 3–5 minutes. Wait for the green tick.
   (If it doesn't start, click "Build Android app", then **Run workflow**.)
5. On your **phone**, open the repository in Chrome, go to **Releases**
   (on the main page, right-hand side or near the bottom), and tap
   **Graft.apk** to download it.
6. Open the downloaded file. Android will ask you to allow Chrome to
   **install unknown apps**. Allow it, go back, and tap **Install**.

Done: *Graft* is now on your home screen like any other app.

## Way 2: build it with Android Studio on a computer

1. Install Android Studio (free, from developer.android.com/studio).
2. **File → Open** and choose this folder. Let it finish syncing.
3. Either plug your phone in by USB (with USB debugging on) and press the
   green **Run** button, or use **Build → Build App Bundle(s) / APK(s) →
   Build APK(s)** and copy `app/build/outputs/apk/debug/app-debug.apk`
   to your phone and open it.

---

## Notes

- **Back up your data now and then:** Settings → Download backup saves a
  file to your phone or Google Drive. Restore it from the same screen.
  Uninstalling the app deletes its data.
- **Getting updates:** every time the app opens it checks this repository's
  Releases for a newer build. If there is one, a yellow banner appears:
  tap **Update**, let it download, then open the file and tap **Update**.
  You can also check any time in Settings. (The repository must be public
  for phones to see new releases; your workout data never leaves the phone.)
- **Publishing an update:** commit any change on GitHub and a new build
  appears on the Releases page automatically, numbered 1.<build>.
- **Updating by hand:** install a newer APK over the top and your data is
  kept. Every build from this project is signed with the same key
  (`app/traininglog.keystore`), so updates always install cleanly.
- Google Play Protect may warn that the app is from an unknown developer.
  That's normal for apps not installed from the Play Store. Tap
  **Install anyway**.
- Needs Android 7 or newer, with Android System WebView kept up to date
  through the Play Store.

## Credits

Exercise illustrations: Exercise data by [RepDB](https://repdb.co) (free tier, used in-app with attribution).
The illustrations are downloaded during the build and bundled in the app only; they are not stored in this repository.

See [CHANGELOG.md](CHANGELOG.md) for every change since the first version.
