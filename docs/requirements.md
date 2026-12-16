# Oban Learns Math: Requirements

Status: Draft for review. Version 0.1, 2026-12-03.

## 1. Purpose

Oban Learns Math is a tablet app that replaces math flash cards. A child can use it alone. The theme is monkeys learning math, with bananas as the teaching aid. The main target is Amazon Fire tablets. The app reports usage and progress to an AWS-hosted API, and the data appears on a CloudWatch dashboard.

The first users are the owner's foster children. Publishing to the Amazon Appstore is a possible later step, so the design avoids anything that would block it.

## 2. Decisions from the planning discussion

On 2026-12-05 cloud reporting was removed: the app keeps everything on the tablet and does not use the internet (option A for the Amazon Appstore). The AWS resources were deleted. FR-26 to FR-28 and FR-30 to FR-33 and the reporting decisions below (rows 5, 17-20) no longer apply. The privacy policy is `docs/privacy-policy.md`.

On 2026-12-03 the level list grew from 17 to 21 levels by adding four story levels (7, 8, 12, 13). No tablet had saved progress yet, so no migration was needed.

| # | Topic | Decision |
|---|-------|----------|
| 1 | Platform | Fire OS tablets (Android). Sideloaded APK first. Appstore later, maybe. |
| 2 | Offline | Fully playable offline. Since 2026-12-05 the app never goes online. |
| 3 | Orientation | Portrait and landscape. |
| 4 | Profiles | Profiles live on the device. A child taps a monkey avatar. No login and no parent PIN. |
| 5 | API auth | A per-install API key. No identity provider. |
| 6 | User model | A profile is a nickname created on the device. |
| 7 | Privacy | Only a nickname is stored. No other personal data. |
| 8 | Level completion | 11 correct answers (see 5.2). |
| 9 | Input | Number pad. |
| 10 | Pressure | No timer and no speed scoring. |
| 11 | After a wrong answer | Show the banana lesson, then move to the next problem. |
| 12 | Last level | Multiplication and division, numbers 1-50 (level 21 since 2026-12-03). Division and multiplication problems are built from products. |
| 13 | Text | Correct spelling. All text and feedback are also spoken aloud. |
| 14 | Animation | Use an existing animation framework, not hand-built engines. |
| 15 | Audio | Sound effects and speech included. |
| 16 | Name | Oban Learns Math (2026-12-06: Monkey Math was rejected by Amazon as resembling another company's title, then Monkey Knows Math was judged too close to it) |
| 17 | Backend | API Gateway, Lambda, DynamoDB, CloudFormation. |
| 18 | Dashboard | CloudWatch Dashboard. |
| 19 | Metrics | Per-user session time, daily time, success rate, per-level accuracy, average time per question, most-missed problems. |
| 20 | AWS | Removed 2026-12-05. |
| 21 | Repo | GitHub: `tmb28054/Oban-Learns-Math` (moved from GitGateway on 2026-12-05, renamed on 2026-12-06, and renamed again to match the app name). |

## 3. Assumptions to confirm

These were not fully answered. The design uses these defaults until you say otherwise.

- **A1. Level 4-6 range.** The operands are 0-19. Subtraction results are never negative. Addition results can reach 38.
- **A2. Level 10 zero.** Multiplication includes 0 as a factor, as written (0-9).
- **A3. Level 11 division.** Division uses whole-number answers only, built from products. The divisor is 1-9 (never 0). The dividend is at most 81. The answer is 0-9.
- **A4. Levels 14 and 15 question format.** The child sees a number such as 12 and taps prime tiles (2, 3, 5, 7, ...) to build the factor list, for example 2 x 2 x 3. This avoids typing on a number pad. The child checks the answer with a "Done" button. The order of the factors does not matter.
- **A5. Level 9 input.** The child fills in the missing number with the number pad. Multiple choice is not used. (Skip counting was first proposed as tap-to-choose, but the later answer said number pad.)
- **A6. Level 16-21 division.** The dividend is a multiple of the divisor, so answers are whole numbers.
- **A7. Levels 18 and 21.** Confirmed. Level 18 mixes multiplication and division within 1-20. Level 21 mixes multiplication and division within 1-50.
- **A8. Level 17 limits.** Division with divisor and answer 1-20 gives dividends up to 400. Level 17's example (70 / 5) fits. Level 19 has answers up to 50; see A9.
- **A9. Level 19-20 size.** Confirmed. In levels 19 and 20 (and the 1-50 mix in level 21), one factor (or the divisor) is capped at 20 and the other goes up to 50. Products reach at most 1000. Number entry allows up to 4 digits.
- **A10. Completion counting.** Only correct answers count toward the 11. Wrong answers do not reset progress (see 5.2).
- **A11. Retry.** After a wrong answer the lesson plays, then the next problem appears. The missed problem may come back later in the same level.
- **A12. AWS.** No longer applies; the backend was removed on 2026-12-05.
- **A13. Reinstall.** Confirmed. If the app is reinstalled, profiles and progress start fresh at level 1. There is no recovery code and no progress download.

## 4. Users

- **Child (primary).** Ages roughly 5 to 12. May not read well. Uses the app alone.
- **Adult (secondary).** Sets up profiles, manages settings. There is no dashboard since 2026-12-05.

## 5. Functional requirements

### 5.1 Profiles

- FR-1. On first launch the app shows a profile screen with a button to add a profile.
- FR-2. A new profile has a nickname (1 to 20 characters) and a monkey avatar chosen from a fixed set.
- FR-3. The profile screen lists all profiles on the device. Tapping one starts that child's session.
- FR-4. Profiles can be deleted from the device only through a deliberate long-press flow with a confirmation. Deleting does not remove server data.
- FR-5. A profile has a stable random ID created on the device. The API uses this ID plus the nickname.

### 5.2 Levels and progress

- FR-6. The app has 21 levels, defined in section 6. Four of them (7, 8, 12, 13) are word problems built from 50 templates each.
- FR-7. A child starts at the highest unlocked level for their profile. A child can replay any unlocked level.
- FR-8. A level is complete after the child gives 11 correct answers in that level. Answers across several sessions add up. The count resets only if the child restarts the level.
- FR-9. Completing a level unlocks the next one and shows a celebration.
- FR-10. Progress is stored on the device first, then synced to the API.
- FR-11. Progress lives on the device. The server keeps a copy for reporting, but the app does not restore from it. A reinstalled app starts every profile at level 1 (A13).

### 5.3 Questions and answers

- FR-12. Each question is generated from the level's rules, so no fixed question bank is needed.
- FR-13. The app reads each question aloud automatically, with a button to hear it again.
- FR-14. Answers use an on-screen number pad with digits, a backspace key and a submit key. Levels 14 and 15 use prime tiles (A4).
- FR-15. There is no timer. The app records the time to answer but never shows it to the child.
- FR-16. The app avoids repeating the same question back to back.

### 5.4 Feedback and teaching animations

- FR-17. A correct answer plays a short monkey celebration with spoken praise, such as "Good job! You're doing great!". Praise lines vary.
- FR-18. A wrong answer plays the level's teaching animation, narrated aloud. The last frame (the answer) stays on screen with a **Continue** button, and the next problem appears only when the child taps it (added 2026-12-06 after feedback that the lesson moved on too fast). The tone is kind and encouraging. No buzzer sounds or negative scores are shown to the child.
- FR-19. The teaching animation depends on the level:

| Levels | Wrong-answer animation |
|--------|------------------------|
| 1 | Bananas appear in two groups, then slide together and are counted. |
| 2 | Bananas appear, some are taken away (a monkey eats or tosses them), the rest are counted. |
| 3 | The animation for the question's operation (level 1 or 2). |
| 4 | Bananas fill a bunch of 10 first, then the leftover bananas are added, and the total is read as tens and ones. |
| 5 | Start with a full bunch of 10 plus ones. Break a bunch when needed, then take bananas away. |
| 6 | The animation for the question's operation (level 4 or 5). |
| 7, 8 | Read the story again with its numbers highlighted, name the sum it asks for, then the level 1 or 2 banana animation. |
| 9 | The monkey counts by X along the sequence, hopping from branch to branch, and lands on the missing number. |
| 10 | The monkey counts by the larger factor, once per group of the smaller factor, with a hop counter. |
| 11 | The monkey counts backwards from the dividend by the divisor, with a counter showing how many hops reach zero. |
| 12, 13 | Read the story again with its numbers highlighted, name the sum it asks for, then the level 10 or 11 counting animation. |
| 14, 15 | The number splits into a tree of two factors, and splitting continues until only primes are left. |
| 16 | Break the numbers into an easier equal problem, for example 14 x 5 becomes 7 x 10, by halving one factor and doubling the other. |
| 17 | Scale both numbers by the same amount to make an easier division, for example 70 / 5 becomes 140 / 10. |
| 18 | The animation for the question's operation (level 16 or 17). |
| 19 | Same style as level 17. |
| 20 | Same style as level 16. |
| 21 | The animation for the question's operation (level 16 or 17 style). |
- FR-20. After 2 seconds the child can tap to skip to the lesson's last frame. Continue is still needed to move on.
- FR-21. Animations use an animation framework (see the design).

### 5.5 Audio

- FR-22. All text the app shows to children is spoken with text-to-speech. Math sentences read naturally, for example "seven plus three".
- FR-23. Sound effects play for taps, correct answers, wrong answers (gentle), level completion and ambient background (optional).
- FR-24. A parent-accessible setting toggles music and speech. It sits behind a small gear icon that needs a long-press. It does not need a PIN.

### 5.6 Offline and sync

- FR-25. The app works with no network at all.
- FR-26. Events (answers, session start and end, level completions) are written to a local queue.
- FR-27. When the network is available, the app uploads queued events in batches. It retries with backoff.
- FR-28. Uploads are idempotent. The server ignores an event it already has.
- FR-29. The app never blocks play on a network call.

### 5.7 Metrics and dashboard

- FR-30. The API records per profile: session start, session end, session duration, answers (correct or not, level, problem, time to answer).
- FR-31. The system computes and publishes these metrics, per nickname:
  - Time in app per session and total per day.
  - Success rate overall and per level.
  - Questions answered per day.
  - Average time per question per level.
  - Highest level reached and levels completed.
  - The most-missed problems.
- FR-32. A CloudWatch Dashboard shows these metrics, with a per-nickname view.
- FR-33. A session ends when the app goes to the background for more than 60 seconds, or the child returns to the profile screen, or the app closes. Idle time inside a session over 120 seconds is not counted.

## 6. Level definitions

"Whole numbers" means no fractions, no remainders, no negatives.

| Level | Topic | Range | Rule |
|-------|-------|-------|------|
| 1 | Addition | 0-9 | Operands 0-9. |
| 2 | Subtraction | 0-9 | Operands 0-9, result >= 0. |
| 3 | Add and subtract | 0-9 | Mix of levels 1 and 2. |
| 4 | Addition | 0-19 | Operands 0-19. |
| 5 | Subtraction | 0-19 | Operands 0-19, result >= 0. |
| 6 | Add and subtract | 0-19 | Mix of levels 4 and 5. |
| 7 | Addition stories | 1-9 | A word problem from one of 50 templates. Both numbers 1-9. |
| 8 | Subtraction stories | 1-9 | 50 templates. Start 2-9, take away 1 up to the start, result >= 0. |
| 9 | Skip counting | X in 2-9, up to 10 x X | A sequence with one missing term, for example 5, 10, 15, __, 25. |
| 10 | Multiplication | 0-9 | Factors 0-9. |
| 11 | Division | 0-9 | Divisor 1-9, answer 0-9, built from products. |
| 12 | Multiplication stories | 1-9 | 50 templates. 2-9 groups with 1-9 items in each. |
| 13 | Division stories | 1-9 | 50 templates, sharing and grouping. Divisor 2-9, answer 1-9, built from products. |
| 14 | Prime decomposition | 4-10 | Break the number into prime factors. |
| 15 | Prime decomposition | 4-50 | Same, larger numbers. |
| 16 | Multiplication | 1-20 | Factors 1-20. |
| 17 | Division | 1-20 | Divisor and answer 1-20, built from products. |
| 18 | Mixed | 1-20 | Multiplication and division from levels 16 and 17. |
| 19 | Division | 1-50 | Answer 1-50, divisor capped at 20, built from products. |
| 20 | Multiplication | 1-50 | One factor 1-50, the other capped at 20. |
| 21 | Mixed | 1-50 | Multiplication and division from levels 19 and 20. |

For level 9, the sequence has 5 terms. The missing term can be in any position. X is chosen at random from 2-9, and the sequence starts at a multiple of X. The sequence never goes beyond 10 x X.

Story levels (7, 8, 12, 13) use 1-9 instead of 0-9, because a zero reads oddly in a story ("Oban finds 0 shells"). Stories use invented animal characters, are read aloud, and are answered with the number pad. A count that can be 1 is always the object of a verb, so every template reads correctly for any number.

## 7. Non-functional requirements

- NFR-1. Runs on Fire OS 7 and later (Fire HD 8 and newer). The app does not require Google Play services.
- NFR-2. Works in portrait and landscape, with large touch targets (at least 56 dp).
- NFR-3. Animations run at 30 fps or better on a Fire HD 8.
- NFR-4. The app contains no ads, no external links the child can follow, and no in-app purchases.
- NFR-5. The app stores only a nickname and an avatar choice for each child. It collects no device identifiers beyond a random install ID.
- NFR-6. All network traffic uses HTTPS.
- NFR-7. No running costs: there is no backend.
- NFR-8. Question generation and level rules are plain code with unit tests.
- NFR-9. Changes follow the global project standards: git, changelog, README, docs, MIT license, Python for scripts.

## 8. Out of scope for the first release

- Parent accounts, login, or a parent PIN.
- Multiple devices sharing one profile live.
- A web dashboard outside CloudWatch.
- Multiple languages.
- Appstore publishing.

## 9. Open questions

1. Assumptions A1-A6, A8, A10 and A11 are still defaults; tell me if any are wrong.
2. Should the app also be usable on phones and non-Fire Android tablets? The design does not prevent it.
