# Monkey Math: Design

Status: Draft for review. Version 0.1, 2026-12-03. Read `requirements.md` first. Requirement IDs (FR-n, NFR-n, A-n) refer to that file.

> **2026-12-05:** reporting was removed. The app is offline only: no upload queue, no session tracking, no API config, and Android network permissions are blocked. Sections 4.6, 4.7 and 5 describe version 0.1.0 and are kept for history. The `backend/` code still exists and the AWS stack may still be deployed.

## 1. Overview

```
 Fire tablet (React Native app)                         AWS us-east-1
+------------------------------+            +-------------------------------------+
| UI + animations + speech     |            | API Gateway (REST, API key + plan)  |
| Level engine (pure TS)       |  HTTPS     |   POST /v1/events                   |
| SQLite: profiles, progress,  +----------->|                                     |
|   event outbox               |  batches   +-----------------+-------------------+
+------------------------------+                              |
                                                     Lambda (Python 3.12)
                                                              |
                                      +-----------------------+--------------------+
                                      |                                            |
                                DynamoDB (events,                       CloudWatch Logs (EMF)
                                profiles, progress,                     -> CloudWatch Metrics
                                daily rollups)                          -> CloudWatch Dashboard
```

The app is the source of truth while offline. The server stores everything the app sends and turns it into metrics.

## 2. Technology choices

| Area | Choice | Why |
|------|--------|-----|
| App framework | React Native with Expo (TypeScript), built to an APK with EAS or a local `expo prebuild` + Gradle | One codebase, large animation ecosystem, builds an APK for sideloading and the Appstore. The two app-side risks are listed in section 11. |
| Animation | `react-native-reanimated` + `react-native-svg` for all animation, including the celebration (falling bananas, hopping monkey). | Teaching animations depend on the numbers in the problem (how many bananas, which groups), so they must be generated from data. Lottie was dropped to keep one animation system and fewer native dependencies. |
| Art | Monkey and banana drawn as SVG components. Fixed avatars set (6 colours/accessories). | No artist needed. Later replaceable by Lottie or Rive files. |
| Speech | `expo-speech` (Android TextToSpeech) | Works offline using the device voice. |
| Sound effects | `expo-audio` with bundled WAV files made by `scripts/make_sounds.py` | Offline, small, no licensing questions. Replace with recorded audio at any time. |
| Local storage | `expo-sqlite` | Needs atomic writes for the outbox and queries for progress. |
| Network state | `@react-native-community/netinfo` | Triggers sync when the device comes online. |
| Unit tests | Jest for the level engine and sync logic | NFR-8. |
| Backend | API Gateway, Lambda (Python 3.12), DynamoDB, CloudFormation | Pay-per-request (NFR-7), matches the existing stack. |
| Dashboard | CloudWatch Dashboard with a dashboard variable for nickname | Chosen by the owner. |
| Scripts | Python (build, deploy, release helpers) | Global project rule. |
| Repo | `botthouse/monkey-math` on GitGateway | Owner decision. |

The local folder is named `learn-math-firetablet-app`. The app name shown to the user is **Monkey Math**.

## 3. Repository layout

```
learn-math-firetablet-app/
  app/                     Expo app
    src/
      engine/              Pure TypeScript: level definitions, question generators, answer checks
      lessons/             Teaching-animation scripts (data) per level family
      ui/                  Screens and components (profiles, play, number pad, celebration)
      animation/           Monkey, banana, bunch, hop-path components
      audio/               Speech and sound effect wrappers
      store/               SQLite schema, repositories, outbox
      sync/                Uploader, downloader, connectivity trigger
      config/              API URL and key (injected at build time)
    assets/                Sounds (generated WAV files)
    __tests__/
  backend/
    template.yaml          CloudFormation
    src/                   Lambda handlers (Python)
    tests/                 pytest with moto
  scripts/                 Python helpers (deploy, build, stack output to app config)
  docs/                    This documentation
  CHANGELOG.md  README.md  LICENSE  .gitignore
```

## 4. App design

### 4.1 Screens

1. **Profiles.** Large avatar tiles, an "add monkey" tile. Long-press a tile for delete (FR-4).
2. **Level map.** A jungle path with 21 stops. Completed levels show a banana medal. Locked levels are dimmed. The current level pulses.
3. **Play.** Question on top, the child's answer in a box, number pad at the bottom (landscape: pad on the right). A speaker button repeats the question. A progress row of 11 bananas fills as the child gets answers right.
4. **Feedback overlay.** Celebration on correct answers. Teaching animation on wrong answers.
5. **Level complete.** A bigger celebration, then back to the level map or on to the next level.
6. **Settings** (gear, long-press): sound, speech, and a "sync now" button with last sync time.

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
profile(id TEXT PK, nickname TEXT, avatar TEXT, created_at INT, deleted INT)
level_progress(profile_id, level INT, correct_count INT, completed INT, completed_at INT,
               PRIMARY KEY(profile_id, level))
outbox(event_id TEXT PK, profile_id TEXT, type TEXT, payload TEXT, created_at INT, sent INT)
kv(key TEXT PK, value TEXT)          -- install id, last sync time, settings
```

All state changes and their outbox events are written in one SQLite transaction, so an event is never lost or sent without the state change.

### 4.6 Sessions and time (FR-33)

- A session starts when a profile opens the level map and ends on: return to the profile screen, 60 seconds in the background, or app close.
- Active time is the sum of intervals between touch or answer events, where each gap is capped at 120 seconds. This keeps a tablet left on a table from inflating time.
- The app emits `session_start` and `session_end` (with `activeSeconds`). If the app is killed, the next launch closes the dangling session using the last recorded activity time.

### 4.7 Sync (FR-25 to FR-29)

- Trigger: app start, return to foreground, connectivity change to online, session end, and a 5-minute timer while online.
- Upload: read up to 100 unsent outbox rows, `POST /v1/events`, mark rows sent on a 2xx response. Rows the server reports as duplicates count as sent. Failures use exponential backoff (30 s up to 15 minutes).
- No download: progress is never restored from the server. A reinstall starts at level 1 (A13).

## 5. Backend design

### 5.1 API

Authentication: API Gateway API key (`x-api-key`) with a usage plan (rate and burst limits and a daily quota). One key is shared by the install base for this private app. The key is not a strong secret because it ships in the app; the usage plan and the narrow API limit the damage. The data is a nickname and quiz results.

`POST /v1/events`
```json
{
  "installId": "uuid",
  "profile": {"id": "uuid", "nickname": "Bobo", "avatar": "monkey-3"},
  "events": [
    {"eventId": "uuid", "type": "session_start", "ts": 1796288000000, "sessionId": "uuid"},
    {"eventId": "uuid", "type": "answer", "ts": 1796288012000, "sessionId": "uuid",
     "level": 4, "key": "add:17+8", "correct": true, "ms": 5200},
    {"eventId": "uuid", "type": "level_complete", "ts": 1796288500000, "level": 4},
    {"eventId": "uuid", "type": "session_end", "ts": 1796288600000, "sessionId": "uuid", "activeSeconds": 412}
  ]
}
```
Response: `{"accepted": n, "duplicates": m}`. Limits: at most 100 events per request and 256 KB. Validation rejects unknown types, nicknames over 20 characters, `ts` more than 14 days old or 1 day in the future, and levels outside 1-21. A rejected event gets an entry in `rejected` with a reason, and the app marks it sent so it does not block the queue.

There is no read endpoint in the first release. The app does not restore progress from the server (requirement A13).

### 5.2 DynamoDB

One table, on-demand billing, point-in-time recovery on.

| Item | PK | SK | Notes |
|------|----|----|-------|
| Profile | `P#<profileId>` | `META` | nickname, avatar, installId, firstSeen, lastSeen |
| Level progress | `P#<profileId>` | `L#<level 2-digit>` | correctCount, completed, completedAt |
| Event | `P#<profileId>` | `E#<ts>#<eventId>` | Raw event, TTL 400 days |
| Daily rollup | `P#<profileId>` | `D#<yyyy-mm-dd>` | activeSeconds, answers, correct |

Idempotency: events are written with `attribute_not_exists(PK)` conditions. Only events that were newly inserted update rollups, progress and metrics, so retries never double count. Progress updates use `ADD` on counters in the same transaction as the event insert (`TransactWriteItems`). A batch is processed event by event.

Level progress rule on the server mirrors the app: `correctCount` increases for each correct `answer` event at that level, capped at 11, and `completed` becomes true at 11 or on a `level_complete` event.

### 5.3 Metrics (CloudWatch)

The Lambda writes **Embedded Metric Format** log lines, so no `PutMetricData` calls are needed. Namespace `MonkeyMath`.

| Metric | Dimensions | Unit | Source |
|--------|------------|------|--------|
| `SessionSeconds` | `Nickname` | Seconds | `session_end.activeSeconds` |
| `Sessions` | `Nickname` | Count | `session_end` |
| `Answers` | `Nickname` | Count | `answer` |
| `Correct` | `Nickname` | None | `answer`: 1 if correct, 0 if not. Its **average is the success rate**. |
| `AnswerMillis` | `Nickname` | Milliseconds | `answer.ms` |
| `LevelReached` | `Nickname` | None | `answer.level`. Its maximum is the highest level played. |
| `LevelsCompleted` | `Nickname` | Count | `level_complete` |

Per-level numbers are **not** CloudWatch metrics. Putting `Level` in the dimensions would create up to 21 times as many billable custom metrics for each child. Per-level accuracy and time per question come from Logs Insights over the structured `answer` log lines instead.

The metric timestamp is the event time, not upload time, so a tablet that was offline for a week still lands on the right days (CloudWatch accepts up to 14 days in the past, which matches the API's 14-day window).

Derived values on the dashboard:
- **Time per day:** `SUM(SessionSeconds)` with a 1-day period.
- **Success rate:** `100 * Average(Correct)`.
- **Average time per question:** `AVG(AnswerMillis)`.

If two children use the same nickname, their metrics merge. The profile screen rejects duplicate nicknames on one device, which covers the expected use.

Nickname is a metric dimension, so each child produces a small, fixed set of metric streams. For a household this is tiny. CloudWatch charges per custom metric (about 8 to 10 per child at current pricing, a few dollars a month for several children); I will confirm pricing before deploying.

### 5.4 Dashboard

Defined in the CloudFormation template (`AWS::CloudWatch::Dashboard`), 14-day default range, days in UTC.

- Two **all kids** charts at the top (active minutes per day and questions per day, using `SEARCH` over the `Nickname` dimension).
- A **Nickname text box** (a dashboard pattern variable) drives every other widget. CloudWatch cannot build a drop-down for a text pattern, so type the nickname exactly as it appears on the tablet. The all-kids charts show the spellings.
- Per nickname: active minutes per day, sessions per day, questions per day, success rate, average seconds per question, highest level played and levels completed.
- Two Logs Insights tables per nickname: **results by level** (answers, success percent, average seconds) and **most-missed problems** (top 10).

The dashboard is deployed. Its Logs Insights queries were run against real test data and return correct results. The variable label must stay under 30 characters (a CloudWatch limit).

### 5.5 Security and operations

- Lambda role has only the table's read/write actions, and log writes.
- API Gateway has request validation on the models above, throttling, and a daily quota in the usage plan.
- DynamoDB encryption uses the AWS-owned key (no KMS cost). The table keeps point-in-time recovery.
- Log retention is 90 days. Raw events expire after 400 days.
- Alarms: Lambda errors, API 5xx. They notify an SNS topic with an email subscription (owner's address set at deploy).
- The stack is tagged and deployed with `cftcli` (`deploy-stack`) or `scripts/deploy.py`.

## 6. Build and release

1. `python3 scripts/deploy.py` deploys the backend stack and writes the API URL and key into `app/src/config/generated.ts` (git-ignored).
2. `python3 scripts/build_apk.py` runs the Expo prebuild and a release Gradle build, and puts the APK in `dist/`.
3. Sideload: enable ADB or "Apps from unknown sources" on the Fire tablet and install the APK (`adb install`).
4. A later Appstore release needs an icon set, screenshots and a privacy statement. The no-data-collection design makes this simple.

## 7. Testing strategy

| Layer | Approach |
|-------|----------|
| Level engine | Jest. Property tests: every generated question is inside the level's range, subtraction is never negative, division is exact, no immediate repeats, prime factor lists multiply back to the number. |
| Lesson builders | Jest. Table tests, including `14 x 5 -> 7 x 10` and `70 / 5 -> 140 / 10`. |
| Spoken text | Jest. No math symbols in `spoken`. |
| Store and outbox | Jest with an in-memory SQLite. State change and outbox row are atomic. |
| Sync | Jest with a fake API: retries, duplicates, offline then online. |
| Backend | pytest with moto: idempotency, validation, rollups, progress, EMF output. |
| Template | `cfn-lint` and `yamllint`. |
| On-device | Manual checklist on a Fire HD tablet: both orientations, no-network play, speech, animation speed. |

## 8. Delivery plan and status

| Milestone | Scope | Status |
|-----------|-------|--------|
| M1 | Level engine for all 21 levels (17 at first, 4 story levels added 2026-12-03), tests | Done |
| M2 | CloudFormation, Lambda, dashboard, deploy script, tests | Deployed 2026-12-03 and verified end to end with test events. |
| M3 | App shell: profiles, level map, play screen, number pad, SQLite, speech, sound | Built. Bundles with Metro. Not run on a device. |
| M4 | Teaching animations, levels 1-13 (as numbered now), and celebration | Built. Lesson content is unit tested. Animation timing not seen on a device. |
| M5 | Sync: outbox, uploader, backoff, session timing | Built and unit tested against real SQLite. The API accepts the same event format, but the app has not synced from a device yet. |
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
| FR-25 to FR-29 offline and sync | 4.5, 4.7 |
| FR-30 to FR-33 metrics, dashboard, sessions | 4.6, 5.3, 5.4 |
| NFR-1 to NFR-9 | 2, 5.5, 7 |

## 10. Decisions and alternatives considered

| Decision | Alternative | Reason |
|----------|-------------|--------|
| React Native + Expo | Flutter | Either works. React Native has a larger set of animation libraries and the engine code is plain TypeScript, which is easy to test. Flutter is a reasonable swap if you prefer it. |
| Data-driven lessons | Pre-rendered Lottie per problem | Each problem has different numbers, so pre-rendered clips would need thousands of variants. |
| EMF logs for metrics | `PutMetricData` calls | EMF is cheaper, needs no extra permissions or latency in the Lambda, and carries the event timestamp. |
| Shared API key | Per-device keys or Cognito | The data is low-risk and the owner asked for no identity provider. A usage plan limits abuse. Per-device keys can be added later without changing the event format. |
| Server computes progress from events | App pushes absolute progress | Events are idempotent, so retries never double count. |

## 11. Risks and open points

1. **TTS on Fire OS.** Fire OS ships its own text-to-speech engine and no Google voices. `expo-speech` should work, but voice quality and the available languages need checking on the actual tablet in M3. Fallback: bundle recorded audio for common phrases.
2. **Google Play services.** Fire tablets lack them. The chosen libraries do not depend on them, but I will confirm on a device at the end of M3.
3. **Cost.** Mostly CloudWatch custom metrics per nickname. Pricing check before deploy.

### Decisions
Resolved on 2026-12-03: levels 14 and 17 mix multiplication and division; levels 15-16 cap one factor at 20; no progress recovery after reinstall; deploy with the `botthouse` AWS profile.
