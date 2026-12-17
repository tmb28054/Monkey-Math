# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]
### Added
- A natural reading voice on fast devices: Kokoro (voice "am_puck"), run on the tablet with sherpa-onnx, no internet. On first start the app measures how fast the device makes speech; Kokoro is used only when it is at least about 1.7 times faster than real time, otherwise (and if anything goes wrong) the tablet's own voice reads aloud. The voice files are fetched at build time by `scripts/fetch_voice.py` and make the app about 150 MB larger.
- Settings shows the open-source licence notice for the voice. See `docs/third-party-notices.md`: the app now includes espeak-ng (GPL-3.0), so the app as distributed is covered by the GPL-3.0.
- A skeleton monkey face, offered all year. Holiday faces, three for each holiday, are offered only around it, by the tablet's calendar, and a child who picked one keeps it all year: Halloween (witch, pumpkin, bat; October), New Year (party hat, top hat, confetti; 26 December to 6 January), Valentine's Day (heart crown, heart glasses, hearts; 1 to 14 February), Easter (bunny, egg, chick; two weeks before Easter to Easter Monday), 4th of July (stripes, star shades, fireworks; 25 June to 7 July) and Thanksgiving (pilgrim, turkey, autumn leaves; 1 November to the Sunday after Thanksgiving).
- 20 new monkey faces (sunglasses, party hat, pirate, headphones, wizard, chef, cowboy, eye patch, mustache, and new fur colors) and 10 Christmas faces (Santa hat, elf hat, reindeer, holly, scarf, snowflake, gingerbread, ornament, candy cane bow, star). The Christmas faces are offered from 1 December to 6 January, by the tablet's calendar. A child who already has one keeps it all year.
- A "Change face" button on the level map. Picking a face saves it at once. The first screen's "Add monkey" form uses the same face picker.
- A profile named "adult" (any capitals) has every level open on the level map.
### Fixed
- Store listing text no longer leans on "monkey" and "Math School", after Amazon failed 1.4.0 for a description that resembles another company's app. The short description, long description, feature bullets and keywords now centre on Oban, banana lessons and flash cards.
- The settings gear on the first screen moved from the bottom edge, where phone gesture bars can block it, to the top right. It now shows a "Hold" label.

### Changed
- The opening story is now "Oban goes to School", and the treehouse sign says "School". "Math School" is no longer used anywhere in the app.
- The Delete key on the number pad and the prime tiles is now red, with a rubout symbol above the word "Delete". Screen readers say "Delete".
- The read-aloud voice sounds more natural. The app now picks the best English voice installed on the tablet (US English first, Enhanced quality first, never one that needs the internet), and speaks at normal pitch and a gentle pace. The old raised pitch made voices sound like a 1980s robot. For the best result, install a higher quality voice in the tablet's text-to-speech settings.
- The repository is now `tmb28054/Oban-Learns-Math`. Links in the store listings, terms of service, design notes and project notes point to the new address (the old address still redirects).
- "Oban goes to Math School" looks like a cartoon. Oban now has a body, arms, legs and a tail, and everything has the same thick outline as the rest of the app. He crouches, hops with squash and stretch, swings his arms, blinks, looks where he is going and moves his mouth when he talks. The teacher waves and talks too. The scenery is richer: a gradient sky, a smiling sun with turning rays, drifting clouds, two layers of hills, a tree whose leaves sway, vines with leaves, a flower meadow, a butterfly, and a Math School treehouse with a chalkboard, a ladder, a flag and a bell that rings. The camera zooms and slides slowly, so the hills move more slowly than Oban (parallax).
- New sound effects for the story, made by `scripts/make_sounds.py`: a pop for the banana, a boing with each hop, the school bell and a cheer. They follow the Sound effects switch in Settings.

### Added
- `docs/terms-of-service.md`, for the optional Terms of Service URL on the Amazon Appstore.

### Fixed
- Banana lessons said "1 more bananas", "Here are 1 bananas" and "1 bananas are left". They now say "1 more banana", "Here is 1 banana" and "1 banana is left", on screen and read aloud.

## [1.4.0] - 2026-12-07

### Added
- A setting for each child: Oban's story plays **Every time**, **Once a day** or **Never**. Grown-ups choose it in Settings (press and hold the gear), where every monkey is listed with the three choices. New monkeys start on Every time. Once a day follows the tablet's calendar, and skipping the story counts as seeing it.

### Changed
- Oban's story now plays after a child taps their monkey (or creates one), instead of when the app starts, so it can follow that child's setting.
- Tablets updating from an earlier version keep all monkeys and progress; the two new profile columns are added on start-up.

## [1.3.0] - 2026-12-06

### Added
- "Oban goes to Math School": a 25-second story that plays every time the app starts, with a Skip button the whole time. Oban (the blue-cap monkey) wakes up in his tree, grabs his backpack and a banana, hops along the vines to the Math School treehouse, is welcomed by the teacher, and says "Let's learn together!". It is drawn and animated in code, narrated by the tablet's voice, and adds no video file. The story is data in `app/src/intro/script.ts`.

## [1.2.0] - 2026-12-06

### Changed
- Renamed the app to **Oban Learns Math**. Amazon rejected "Monkey Math" as resembling another company's title ("Monkey Math School Sunshine"), and "Monkey Knows Math" was too close to it. App name, title screen, privacy policy, listings, feature graphic and build file names are updated; internal identifiers are unchanged.
- The repository is back at https://github.com/tmb28054/Monkey-Math, which is also the app's website and privacy policy location.
- Renamed the story character Milo to Oban, so the app does not share a character name with another monkey math series. Screenshots no longer show a "Milo" profile.

## [1.1.0] - 2026-12-06

### Changed
- Renamed the app to **Monkey Knows Math** (the name Monkey Math was taken): app name, title screen, privacy policy, store listings, feature graphic and build file names. The package name, database, upload key and key backup keep their old internal names, so installed copies update in place and keep their progress.
- The repository moved to https://github.com/tmb28054/monkey-knows-math, and the privacy policy link moved with it.
- After a wrong answer, the lesson's last frame (the answer) now stays on screen with a **Continue** button, and the app says "Tap Continue when you are ready." The next problem appears only after Continue. Tapping during the lesson skips to the answer instead of straight to the next problem.

## [1.0.0] - 2026-12-05

Major version: the parent dashboard and all cloud reporting were removed. The app now keeps everything on the tablet.

### Fixed
- On phones the number pad ran off the screen, hiding Go. Phone-sized screens now get a compact layout (`app/src/ui/layout.ts`) with smaller header, question and keys, still at least 56 dp tall. Tablets are unchanged.
- The lesson monkey looked cross after a wrong answer (brows dipping inwards and a frown). It now looks kind, with raised brows and a soft smile.
- The "Add monkey" tile label wrapped and sat off-centre.

### Added
- Release signing for the Amazon Appstore: `scripts/release_key.py` creates an upload key outside the repo (`~/.monkeymath/`), `scripts/build_apk.py --release` builds a signed AAB and APK, and `app/plugins/withReleaseSigning.js` adds the signing to the generated Android project. The version code is the commit count.
- App icon, adaptive icon, splash, store icons and the Google Play feature graphic (`docs/store/`) drawn from the app's monkey by `scripts/make_icons.py`.
- Appstore listing text, content rating answers and upload steps (`docs/store-listing.md`).
- Google Play listing (`docs/google-play-listing.md`): App content answers, data safety, target audience and closed-test steps.
- Store screenshots from the release build on emulators: eight tablet (1200 × 1920) and eight phone (1080 × 1920) in `docs/store/screenshots/`.
- Backup of the upload key in a private, versioned, encrypted S3 bucket, with restore steps in `docs/building.md`.
- Project facts rule (`.kiro/steering/project.md`): the repo is public, where the privacy policy is published, and how releases are numbered.
- Project rule: 100% test coverage (`.kiro/steering/coverage.md`). Jest and pytest fail below 100% statements, branches, functions and lines. New tests cover the speech, sound, database and services wrappers with mocked Expo modules.
- Component tests for every screen and `App.tsx` (jest-expo and React Native Testing Library), so screens are now inside the 100% rule. 273 app tests in total.
- Privacy policy (`docs/privacy-policy.md`), also shown in the app under Settings, Privacy. A test keeps the two copies the same. Contact: topaz@topazhome.net.
- Four story levels with 50 templates each: addition stories (level 7), subtraction stories (8), multiplication stories (12) and division stories (13). Stories use numbers 1-9 and invented animal characters, are read aloud, and highlight their numbers. A missed story re-reads the story, shows the sum, then plays the matching banana or counting lesson.
- 70 more praise lines for correct answers (82 in total), so praise repeats less often.

### Removed
- The unused template images `android-icon-background.png` and `android-icon-monochrome.png`.
- The AWS backend (`backend/`, `scripts/deploy.py`) and its deployed resources: stack, DynamoDB table with all uploaded data, artifacts bucket, dashboard and alarms.
- Cloud reporting. The app no longer uploads anything: the upload queue, session tracking, sync, API config and the network library are gone, and Android's internet and network-state permissions are blocked. Data left by 0.1.0 (the upload queue and install id) is deleted on first start.

### Fixed
- `primeTree` would loop forever for 1. It now throws for numbers below 2. The app never asked for it.

### Changed
- `App.tsx` is split into start-up and the main app, and the current profile is kept in the screen state, which removed checks that could never fail.
- An unexpected error while adding a monkey now shows "Something went wrong. Please try again." instead of crashing.
- App tests compile with Babel instead of ts-jest; `npm test` runs `tsc --noEmit` first.
- Removed two branches that could never run (in the halve-and-double lesson and in answer recording) and an unused `deleteKv`.
- Python build-script tests moved to `tests/`, with a root `pyproject.toml`.
- The repository moved from GitGateway to GitHub (`tmb28054/Monkey-Math`).
- Removing a monkey now deletes it and its progress from the tablet instead of hiding it.
- Levels renumbered from 17 to 21: counting by X is now level 9, multiplication and division 0-9 are 10 and 11, prime factors are 14 and 15, and the larger multiplication and division levels are 16-21.
- `npm run android` now builds and installs the native app (`expo run:android`) instead of opening Expo Go.
- Android Studio's `.idea/` folder is git-ignored.

## [0.1.0] - 2026-12-03

### Added
- Requirements and design documents (`docs/requirements.md`, `docs/design.md`), plus a build guide, user guide, FAQ and Fire tablet test checklist.
- Level engine (`app/src/engine`): question generators for all 17 levels, answer checking, and a question stream that avoids repeats, limits op streaks on mixed levels and replays missed problems.
- Teaching lessons (`app/src/lessons`): bananas (add, subtract, bunches of 10), skip counting, multiplication and division hops, prime factor tree, and break-down lessons for larger multiplication and division.
- App (`app/`): profile picker, level map, play screen with number pad and prime tiles, animated lesson player, celebration, settings, spoken questions and praise, generated sound effects.
- Local SQLite store with level progress, an upload outbox, session timing (idle-capped, background-aware, crash recovery) and a sync manager with backoff.
- Backend (`backend/`): events Lambda with validation and idempotent writes, CloudFormation template (API Gateway with usage plan, DynamoDB, CloudWatch EMF metrics, dashboard, alarms).
- `scripts/deploy.py`, `scripts/build_apk.py` and `scripts/make_sounds.py`.
- Jest tests (144) and pytest tests (78, 99% coverage). pylint 10/10, bandit clean, cfn-lint and yamllint clean.

### Changed
- Recorded decisions: levels 14/17 mix multiplication and division, levels 15-16 cap one factor at 20, no progress recovery after reinstall, deploy with the `botthouse` profile.
- Design: Lottie dropped (all animation uses Reanimated and SVG); metrics use only the Nickname dimension, with per-level results from Logs Insights; the progress read endpoint was removed.

### Fixed
- Dashboard variable label was over CloudWatch's 30-character limit, which failed the first stack create.
- `scripts/deploy.py` now removes a stack left in `ROLLBACK_COMPLETE` by a failed first create before trying again.

### Deployed
- 2026-12-03: `monkey-math` stack in us-east-1, verified with labelled test events. Deleted on 2026-12-05.

### Known gaps
- Not run on a device or emulator yet. No APK has been built.
