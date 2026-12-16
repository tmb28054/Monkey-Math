# Oban Learns Math: Design

Status: Draft for review. Version 0.1, 2026-12-03. Read `requirements.md` first. Requirement IDs (FR-n, NFR-n, A-n) refer to that file.

> **History.** Version 0.1.0 (2026-12-03) also uploaded progress and usage to an AWS API (API Gateway, Lambda, DynamoDB) that fed a CloudWatch dashboard. On 2026-12-05 that reporting was removed so the app could collect no data at all, and the AWS resources and `backend/` code were deleted. The 0.1.0 design is in git history.

## 1. Overview

```
 Fire tablet (React Native app, no network access)
+-------------------------------------------------+
| UI + animations + speech + sound                |
| Level engine and story templates (pure TS)      |
| SQLite: profiles, level progress, settings      |
+-------------------------------------------------+
```

Everything the app needs and saves is on the tablet. The Android build blocks the internet and network-state permissions, so the app cannot connect anywhere. The privacy policy (`privacy-policy.md`) is shown in the app.

## 2. Technology choices

| Area | Choice | Why |
|------|--------|-----|
| App framework | React Native with Expo (TypeScript), built to an APK with EAS or a local `expo prebuild` + Gradle | One codebase, large animation ecosystem, builds an APK for sideloading and the Appstore. The two app-side risks are listed in section 11. |
| Animation | `react-native-reanimated` + `react-native-svg` for all animation, including the celebration (falling bananas, hopping monkey). | Teaching animations depend on the numbers in the problem (how many bananas, which groups), so they must be generated from data. Lottie was dropped to keep one animation system and fewer native dependencies. |
| Art | Monkey and banana drawn as SVG components. Fixed avatars set (6 colours/accessories). | No artist needed. Later replaceable by Lottie or Rive files. |
| Speech | `expo-speech` (Android TextToSpeech) | Works offline using the device voice. |
| Sound effects | `expo-audio` with bundled WAV files made by `scripts/make_sounds.py` | Offline, small, no licensing questions. Replace with recorded audio at any time. |
| Local storage | `expo-sqlite` | Atomic writes for answers and progress, simple queries. |
| Unit tests | Jest for the engine, stories, lessons, store and privacy checks; pytest for the Python scripts | NFR-8. |
| Scripts | Python (APK build, sound generation) | Global project rule. |
| Repo | `tmb28054/Oban-Learns-Math` on GitHub | Owner decision. |

The local folder is named `learn-math-firetablet-app`. The app name shown to the user is **Oban Learns Math**.

## 3. Repository layout

```
learn-math-firetablet-app/
  app/                     Expo app
    src/
      engine/              Pure TypeScript: levels, question generators, story templates, answer checks
      lessons/             Teaching-animation scripts (data) per level family
      ui/                  Screens and components (profiles, level map, play, number pad, settings, privacy)
      audio/               Speech, sound effects, praise lines
      store/               SQLite schema and repository
      privacy.ts           Privacy policy text shown in the app
    assets/                Icons, generated WAV sounds
    __tests__/
  scripts/                 Python helpers: build_apk.py, make_sounds.py
  tests/                   pytest tests for the scripts
  docs/                    This documentation
  CHANGELOG.md  README.md  LICENSE  pyproject.toml  .gitignore
```

## 4. App design

### 4.1 Screens

0. **Intro story** (after a child picks or creates their monkey): "Oban goes to Math School", about 25 seconds, Skip button always visible. Scenes, captions, Oban's positions, his action and expression, the speaker, the camera move and the sound cues are data in `src/intro/script.ts`. `ui/IntroScene.tsx` plays them: it reads each caption aloud, moves a slow camera (zoom and sideways slide, with the hills sliding less than the foreground for depth) and plays the scene's sounds. `ui/cartoon.tsx` draws a full-body monkey (outlined head, body, swinging arms and legs, tail, blinking eyes, talking mouth), `ui/introWorld.tsx` draws the scenery, and `intro/motion.ts` holds the numbers (swing angles, pivots, squash and stretch, sound times) as small functions that also run inside animated styles. Each profile has an intro mode (`always`, `daily`, `never`; default `always`). `src/intro/schedule.ts` decides whether to play it from the mode, the profile's last seen day and today's local date. Finishing or skipping it saves today as the seen day.

1. **Profiles.** Large avatar tiles, an "add monkey" tile. Long-press a tile for delete (FR-4).
2. **Level map.** A jungle path with 21 stops. Completed levels show a banana medal. Locked levels are dimmed. The current level pulses.
3. **Play.** Question on top, the child's answer in a box, number pad at the bottom (landscape: pad on the right). A speaker button repeats the question. A progress row of 11 bananas fills as the child gets answers right.
4. **Feedback overlay.** Celebration on correct answers. Teaching animation on wrong answers.
5. **Level complete.** A bigger celebration, then back to the level map or on to the next level.
6. **Settings** (gear, long-press): sound, speech, the intro mode for each child, and the privacy policy.

### 4.2 Level engine (`src/engine`)

Pure functions with no UI or I/O. This is the most important unit-tested part.

```ts
type Op = 'add' | 'sub' | 'mul' | 'div' | 'skip' | 'prime';

interface Question {
  id: string;            // random, used for event idempotency
  level: number;
  op: Op;
  operands: number[];    // e.g. [14, 5] for 14 x 5; for skip: X and the sequence
  prompt: string;        // text to display
  spoken: string;        // text to speak, e.g. "fourteen times five"
  answer: number | number[];  // number, or sorted prime factors for 'prime'
  key: string;           // normalised, e.g. "mul:14x5", used to count most-missed problems
}

interface LevelSpec {
  level: number;
  ops: Op[];                       // ops that can be drawn
  generate(rng: Rng, last?: Question): Question;
}
```

Rules:
- The random number generator is injected so tests can use a seed.
- `generate` never returns the same `key` as `last` (FR-16).
- Subtraction draws `a >= b`. Division picks answer and divisor first, then sets the dividend to their product, so every division is exact (A3, A6).
- Mixed levels choose the op at random, roughly half each, with the constraint that the same op does not appear more than 3 times in a row.
- Level 9 (skip counting) follows requirements section 6.
- Story levels (7, 8, 12, 13) pick one of 50 templates for the op (`engine/stories.ts`), two different character names and the numbers, and fill the template. The story is kept as parts so the numbers can be highlighted. `prompt` and `spoken` are the story text, and `key` is the same as for the plain number problem (for example `add:3+4`).
- Levels 14 and 15 pick a number in range, and the answer is its sorted prime factor list. Primes themselves (5, 7) are excluded by the range 4-10 and 4-50 rule only when composite is required. The generator draws composites only, since "decomposing" a prime has no meaning.
- Missed problems are replayed. If the child missed a question, its `key` goes into a small per-level retry list and is mixed back in after at least 3 other questions (A11).
- Level completion: `correctCount >= 11` (FR-8). The count is stored per profile and level and survives restarts.

### 4.3 Teaching animations

A lesson is data, not code. For a missed question, `buildLesson(question)` in `lessons/` returns a list of **frames**. One player component (`LessonPlayer`) shows each frame in turn, animates its picture with Reanimated, and reads the frame's spoken text aloud.
```ts
interface Frame {
  text: string;   // caption, may contain symbols like + and ×
  say: string;    // spoken text, words only
  visual:
    | { kind: 'bananas'; groups: BananaGroup[] }            // piles and bunches, with crossed-out bananas
    | { kind: 'hops'; visited: number[]; max: number; direction: 'up' | 'down'; tally: string }
    | { kind: 'tree'; rows: TreeNode[][] }                  // prime factor tree, one row per split
    | { kind: 'equation'; lines: string[] }                 // working shown as text, last line highlighted
    | { kind: 'story'; parts: StoryPart[] };                // a story question with its numbers highlighted
}
```
Story questions (levels 7, 8, 12, 13) get two frames first: the story again with its numbers highlighted (a `story` visual), then the sum it asks for, such as `3 + 4 = ?`. The number lesson for the level family follows.

Lesson builders by family:

| Family | Levels | Builder summary |
|--------|--------|-----------------|
| `bananaAdd` | 1, 3, 7 (add) | Show a bananas, show b more, put them together, count the total. |
| `bananaSub` | 2, 3, 8 (sub) | Show a bananas, cross out b of them, count what is left. |
| `bananaTenAdd` | 4, 6 (add) | Show both groups as bunches of 10 plus singles, pack a new bunch when singles reach 10, read the total as bunches and bananas. |
| `bananaTenSub` | 5, 6 (sub) | Show a as bunches and singles, take away whole bunches first, open a bunch when singles run out, cross out the rest. |
| `skipCount` | 9 | Hop by X from the term before the blank (or from the step before the first term) to the missing number. |
| `mulCount` | 10, 12 | Hop by the larger factor, once per unit of the smaller factor, with a hop counter. |
| `divCount` | 11, 13 | Hop backwards by the divisor from the dividend until zero, counting hops. |
| `primeTree` | 14, 15 | Split every composite into its smallest prime and the rest, row by row, until all leaves are prime (green). |
| `mulBreak` | 16, 18, 20, 21 | Halve one factor and double the other until one is a multiple of 10, then multiply and add a zero. Otherwise split into tens and ones (or repeated addition for tiny factors). |
| `divBreak` | 17, 18, 19, 21 | Scale both numbers so the divisor is 10, then drop a zero. Otherwise split the answer into tens and ones, or repeat subtraction for small answers. |

**Easier forms**
- Multiplication, `a x b`: if one factor is even and the other is 5, double/halve to make `x 10` (14 x 5 becomes 7 x 10). In general, find the factor pair (p, q) with `a = p*k`, `b = q/k` where `k` makes one factor a multiple of 10 or a power of 10, and the other a smaller whole number. If no such pair exists, split one factor into tens and ones (for example 13 x 6 = 10 x 6 + 3 x 6) and add the parts.
- Division, `a / b`: multiply both by the factor that turns `b` into 10 or 100 when that is a whole number (70 / 5 = 140 / 10). If `b` does not divide 10 or 100, split `a` into two parts that each divide by `b` and add the answers.

Both builders are pure and unit tested against a table of examples (including the two examples from the requirements).

Banana scenes use bunches of 10 once a number reaches 10, so no scene shows more than about 20 pictures. Multiplication and division from level 16 on use the equation visual, not bananas, because the numbers are too large to draw.

### 4.4 Audio and speech

- A `speak(text)` wrapper queues utterances and cancels on screen change.
- Numbers are written as digits in `spoken` text and let the TTS engine read them; the math words ("plus", "minus", "times", "divided by", "equals") are spelled out. Tests check that no symbols like `+` or `x` appear in `spoken`.
- Praise lines come from a list of about 12 variants, picked at random without immediate repeat.
- If no TTS voice is installed, the app shows a one-time note on the settings screen and keeps working silently.

### 4.5 Local storage (SQLite)

```
profile(id TEXT PK, nickname TEXT, avatar TEXT, created_at INT, deleted INT,
        intro_mode TEXT DEFAULT 'always', intro_seen_day TEXT)   -- intro columns added in 1.4.0
level_progress(profile_id, level INT, correct_count INT, completed INT, completed_at INT,
               PRIMARY KEY(profile_id, level))
kv(key TEXT PK, value TEXT)          -- sound and speech settings
```

Each answer and its level-progress change are written in one SQLite transaction. On start, the app removes data left by 0.1.0 (the upload queue, install id, open-session record and hidden profiles). It also adds any profile columns that older versions lack (`ADDED_PROFILE_COLUMNS` in `store/db.ts`, checked with `PRAGMA table_info`). Removing a monkey deletes it and its progress.

## 6. Build and release

1. `python3 scripts/build_apk.py` runs the Expo prebuild and a release Gradle build, and puts the APK in `dist/`.
2. Sideload: enable ADB or "Apps from unknown sources" on the Fire tablet and install the APK (`adb install`).
3. An Appstore release needs real artwork, screenshots, a release signing key and the privacy policy at a public URL.

## 7. Testing strategy

Coverage must be 100% (statements, branches, functions, lines) for all app code, including screens and `App.tsx`, and for `scripts/`. Jest and pytest fail below that. The rule is in `.kiro/steering/coverage.md`. Screens are tested with jest-expo and React Native Testing Library, with fakes for speech, audio and Reanimated.

| Layer | Approach |
|-------|----------|
| Level engine | Jest. Property tests: every generated question is inside the level's range, subtraction is never negative, division is exact, no immediate repeats, prime factor lists multiply back to the number. |
| Lesson builders | Jest. Table tests, including `14 x 5 -> 7 x 10` and `70 / 5 -> 140 / 10`. |
| Spoken text | Jest. No math symbols in `spoken`. |
| Stories | Jest. 50 templates per op, every template renders for every number, singular and plural nouns are right. |
| Store | Jest with a real in-memory SQLite: progress, atomic answers, profile deletion, cleanup of 0.1.0 data. |
| Screens | jest-expo and React Native Testing Library: every screen and `App`, including answering, lessons, level completion, profiles, settings, the privacy page and start-up failure. |
| Offline and privacy | Jest. Network permissions blocked, no network library or calls, policy in the app matches `privacy-policy.md`. |
| Scripts | pytest, pylint and bandit for `scripts/`. |
| On-device | Manual checklist on a Fire HD tablet: both orientations, no-network play, speech, animation speed. |

## 8. Delivery plan and status

| Milestone | Scope | Status |
|-----------|-------|--------|
| M1 | Level engine for all 21 levels (17 at first, 4 story levels added 2026-12-03), tests | Done |
| M2 | Backend and dashboard | Built and deployed in 0.1.0, then removed on 2026-12-05. |
| M3 | App shell: profiles, level map, play screen, number pad, SQLite, speech, sound | Built. Bundles with Metro. Not run on a device. |
| M4 | Teaching animations, levels 1-13 (as numbered now), and celebration | Built. Lesson content is unit tested. Animation timing not seen on a device. |
| M5 | Sync | Built in 0.1.0, then removed on 2026-12-05. |
| M6 | Teaching animations, levels 14-21 | Built, same caveat as M4. |
| M7 | Fire tablet testing and polish | **Not done.** Needs a tablet and an Android toolchain. See `docs/device-test-checklist.md`. |

## 9. Mapping to requirements

| Requirement | Section |
|-------------|---------|
| FR-1 to FR-5 profiles | 4.1, 4.5 |
| FR-6 to FR-11 levels and progress | 4.2, 4.5, 5.2 |
| FR-12 to FR-16 questions and input | 4.2 |
| FR-17 to FR-21 feedback and animation | 4.3 |
| FR-22 to FR-24 audio | 4.4 |
| FR-25, FR-29 offline | 1, 4.5 |
| NFR-1 to NFR-9 | 1, 2, 7 |

## 10. Decisions and alternatives considered

| Decision | Alternative | Reason |
|----------|-------------|--------|
| React Native + Expo | Flutter | Either works. React Native has a larger set of animation libraries and the engine code is plain TypeScript, which is easy to test. Flutter is a reasonable swap if you prefer it. |
| No reporting, offline only | Opt-in reporting with parental consent | Collecting nothing keeps the app simple and avoids children's-privacy consent requirements for an Appstore release. |
| Data-driven lessons | Pre-rendered Lottie per problem | Each problem has different numbers, so pre-rendered clips would need thousands of variants. |

## 11. Risks and open points

1. **TTS on Fire OS.** Fire OS ships its own text-to-speech engine and no Google voices. `expo-speech` should work, but voice quality and the available languages need checking on the actual tablet in M3. Fallback: bundle recorded audio for common phrases.
2. **Google Play services.** Fire tablets lack them. The chosen libraries do not depend on them, but I will confirm on a device at the end of M3.

### Decisions
Resolved on 2026-12-03: the two mix levels (now 18 and 21) mix multiplication and division; the 1-50 levels cap one factor at 20; no progress recovery after reinstall.
Resolved on 2026-12-05: no reporting, everything stays on the tablet.
