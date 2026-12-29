/* Graft changelog, newest first. Version 1.N = GitHub build N. */
window.CHANGELOG = [
 { v: 57, date: '29 Dec 2026', items: [
  'Phone notifications for achievements: each one you unlock shows as a notification with its medal. Tap it to open your achievements.',
  'They have their own "Achievements" notification channel, so you can turn them off or change their sound without affecting the rest timer.'] },
 { v: 56, date: '29 Dec 2026', items: [
  'New achievement emblems: hexagonal medals with a bronze, silver, gold or orange rim, a drawing for each achievement (bench, squat, deadlift and press figures, plates, scales, a fire helmet and more) and the milestone on a banner.'] },
 { v: 55, date: '29 Dec 2026', items: [
  'Achievements: 65 badges in bronze, silver, gold and orange for workouts, weekly streaks, tonnes lifted, big-lift milestones (bench, squat, deadlift, overhead press, the 300/400/500 clubs and bodyweight targets), PRs, exercise variety, cardio distance, fireground work and good habits.',
  'Your past workouts count: each badge is dated to the workout that earned it.',
  'New badges pop up on the "Workout done" screen. Progress tab shows your latest badges and the two you\'re closest to; tap it to see them all with progress bars.'] },
 { v: 54, date: '29 Dec 2026', items: [
  'Google account backup: Graft keeps a copy of all your data that Android backs up to your Google account automatically. See Settings → Google account backup.',
  'Reinstall Graft or set up a new phone with the same Google account, and Graft offers to restore your workouts, routines and bodyweight log.'] },
 { v: 53, date: '29 Dec 2026', items: [
  'More detail to Health Connect: estimated calories for every workout (from its length, any cardio, and your bodyweight), distance for cardio, and the right activity type (running, cycling, rowing and so on) instead of everything being strength training.',
  'Each set is sent as its own segment with the movement (bench press, squat, curl and so on) and reps, and the full set list is in the workout notes.',
  'Graft now notes the time you tick each set, so set timings are exact from now on.',
  'Tap Settings → Health Connect → Allow more to give the two new permissions, then Send all past data to add the detail to old workouts without duplicating them.'] },
 { v: 52, date: '29 Dec 2026', items: [
  'Fixed Health Connect\'s Connect button on Android 14 and newer, where it showed a "No Activity found" error.'] },
 { v: 51, date: '29 Dec 2026', items: [
  'Health Connect: Settings → Health Connect → Connect. Finished workouts and bodyweight are sent to Android\'s health store automatically, and there\'s a button to send all your past data.',
  'New Activity card on the Progress tab: steps today, your 7-day average with a bar for each day, and your latest resting heart rate from Health Connect.',
  'Needs Android 8 or newer. (Build 1.49 failed and 1.50 updated the build tools for Health Connect.)'] },
 { v: 48, date: '29 Dec 2026', items: [
  'Tap the "Last workout" card on the Workout tab to see the whole workout: every set, warm-ups, effort, notes, best set, estimated 1RM, volume and PRs.'] },
 { v: 47, date: '29 Dec 2026', items: [
  'Added this changelog: Settings → What\'s new. After each update, Graft now shows you what changed.'] },
 { v: 46, date: '28 Dec 2026', items: [
  'Tidied the names of the new exercises to match the rest (sentence case).'] },
 { v: 45, date: '28 Dec 2026', items: [
  '122 more gym exercises with pictures, equipment and form tips. Now 296 in total.',
  'New machines: leg press variants, glute drive, calf raise machines, lateral raise machine, shrug machine, back extension machine, assisted pull-up and dip machines, triceps extension machine, ab crunch machine and more.',
  'New cable, Smith machine, barbell, dumbbell, core and cardio moves, from V-bar pulldowns and seal rows to treadmill and exercise bike.',
  'Machine incline press now shows the Smith machine incline press picture.'] },
 { v: 44, date: '28 Dec 2026', items: [
  'Machine bicep curl, Machine chest fly and Machine incline press are now built in, with pictures and tips.',
  'Custom exercises with the same name as a built-in one are merged into it automatically. History, PRs and routines carry over.'] },
 { v: 43, date: '28 Dec 2026', items: ['The top card on the Workout tab is centred.'] },
 { v: 42, date: '28 Dec 2026', items: ['Slimmer week row: small day circles. Orange means trained, an outline marks today.'] },
 { v: 41, date: '28 Dec 2026', items: ['The Workout tab now says "Ready to graft?"'] },
 { v: 40, date: '28 Dec 2026', items: ['New app icon: the GRAFT wordmark over an orange barbell.', 'Matching barbell logo in the header.'] },
 { v: 39, date: '28 Dec 2026', items: ['Renamed the app from Ironbook to Graft. All your data carries over.'] },
 { v: 38, date: '28 Dec 2026', items: [
  'Smoother tab swiping: the page follows your finger and springs back on a short swipe.',
  'The Exercises tab opens more than twice as fast.',
  'Solid bottom bar on phones, quicker to redraw than the old blurred one.'] },
 { v: 37, date: '28 Dec 2026', items: ['Swipe left or right to move between tabs.'] },
 { v: 36, date: '28 Dec 2026', items: ['Fixed glitchy routine tile dragging: a copy now follows your finger and a gap shows where it will land.'] },
 { v: 35, date: '28 Dec 2026', items: ['Press and hold a routine tile, then drag it to reorder your routines.'] },
 { v: 34, date: '28 Dec 2026', items: [
  'Save any past workout as a routine, from History or the "Last workout" card.',
  '+ New tile for making a routine from scratch.',
  'Edit and Delete any routine, built-in ones included, straight from the Workout tab.'] },
 { v: 33, date: '28 Dec 2026', items: ['The keyboard no longer hides the box you\'re typing in. The tab bar hides and the box scrolls into view.'] },
 { v: 32, date: '28 Dec 2026', items: ['If you change a routine during a workout, the finish screen offers to save your version as a new routine or update the original.'] },
 { v: 31, date: '28 Dec 2026', items: ['Swap exercise: replace an exercise mid-workout with an alternative for the same muscle, keeping its sets and rep targets.'] },
 { v: 30, date: '27 Dec 2026', items: ['Calendar planning: events are marked with your Google account and a sync is requested straight away. Calendar check shows the upload status.'] },
 { v: 29, date: '27 Dec 2026', items: ['Calendar: option to add planned workouts through the calendar app (later removed in favour of adding them directly).'] },
 { v: 28, date: '27 Dec 2026', items: ['Re-planning clears any leftover planned workouts, so nothing doubles up. Calendar check shows whether events display.'] },
 { v: 27, date: '27 Dec 2026', items: ['Calendar check: reads back exactly what Graft put in your phone\'s calendar.'] },
 { v: 26, date: '27 Dec 2026', items: ['Calendar: each planned day is added on its own and any errors are shown, so one bad day can\'t stop the rest.'] },
 { v: 25, date: '27 Dec 2026', items: [
  'Plan in calendar: pick a routine and time for each day, choose how many weeks, and Graft adds repeating events with reminders to your phone\'s calendar.',
  '"Planned for today" card with a Start button on the Workout tab.'] },
 { v: 24, date: '27 Dec 2026', items: ['Routines show as small tiles. Tap one to see its exercises, then Start.'] },
 { v: 23, date: '27 Dec 2026', items: ['Routines collapse to their names and expand when tapped.'] },
 { v: 22, date: '27 Dec 2026', items: ['New routines: Chest day, Back day, Shoulders day, Arms day and Legs day, with sets, rep targets and tips.'] },
 { v: 21, date: '27 Dec 2026', items: ['Real exercise illustrations from RepDB replace the stick figures, with before-and-after pictures on each exercise.'] },
 { v: 20, date: '27 Dec 2026', items: ['Smaller exercise cards during a workout. Finished exercises fold away to a one-line summary.'] },
 { v: 19, date: '27 Dec 2026', items: ['Removed the plate calculator.'] },
 { v: 18, date: '27 Dec 2026', items: ['Drag exercises by their handle to reorder them during a workout.'] },
 { v: 17, date: '27 Dec 2026', items: ['Redrawn exercise demos with shaped figures and realistic equipment.'] },
 { v: 16, date: '27 Dec 2026', items: ['52 more exercises: Olympic lifts, kettlebells, calisthenics, plyometrics, core, grip, carries, rucking and sledgehammer work.'] },
 { v: 15, date: '26 Dec 2026', items: ['55 more exercises: machines, hinge variations, carries, sled work and firefighter-style conditioning.'] },
 { v: 14, date: '22 Dec 2026', items: [
  'Next-weight suggestions: go up when you hit your reps, drop back after repeated misses.',
  'Warm-up sets, supersets, set effort (RPE) and set notes.',
  'Workout calendar, 1-rep max calculator, bodyweight log and fitness tests.',
  'Rest timer notifications, share a workout as an image, and automatic backup to a folder.'] },
 { v: 13, date: '22 Dec 2026', items: ['Renamed the app from Training Log to Ironbook.'] },
 { v: 12, date: '22 Dec 2026', items: ['New colour scheme: monochrome with a burnt-orange accent, and a new icon.'] },
 { v: 11, date: '22 Dec 2026', items: [
  'Redesign: sleeker look, icon tab bar, home card, grouped lists and a new font.',
  'Routines show as compact tiles on the Workout tab. (Build 1.10 failed and was skipped.)'] },
 { v: 8, date: '6 Dec 2026', items: ['Built-in Push, Pull, Legs and Compound Day routines.'] },
 { v: 7, date: '5 Dec 2026', items: ['The 5×5 template is now a single "5×5 Compound" routine.'] },
 { v: 6, date: '5 Dec 2026', items: ['Default 5×5 compound routine, and rep targets for each exercise in a routine.'] },
 { v: 5, date: '4 Dec 2026', items: ['Exercise pictures: animated figures, plus the equipment needed and a tip for each exercise.'] },
 { v: 4, date: '4 Dec 2026', items: ['Tidy-up of the first upload. No change to the app.'] },
 { v: 3, date: '4 Dec 2026', items: [
  'First installable Android version: log workouts with sets, reps and weights; exercise library; history, progress charts and PRs; routines; rest timer; backup and restore.',
  'Update banner: Graft checks GitHub for new versions and offers to install them.'] },
 { v: 1, date: '4 Dec 2026', items: ['Builds 1.1 and 1.2 set up the automatic app builds on GitHub.'] },
];
