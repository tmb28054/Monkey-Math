# Amazon Appstore listing

Text and settings to paste into the Amazon Developer Console. Character limits are
the console's limits at the time of writing; the console shows a counter.

## App information

| Field | Value |
|-------|-------|
| App title | Monkey Math |
| App SKU | monkey-math |
| Category | Education → Math (also suitable: Kids → Learning) |
| Package name | `net.botthouse.monkeymath` |
| Contact email | topaz@topazhome.net |
| Privacy policy URL | *To decide: see "Privacy policy URL" below.* |

## Short description

> Math practice for kids, with monkeys and bananas that show how each problem works.

## Long description

> Monkey Math turns math flash cards into a friendly game a child can play alone.
>
> Pick a monkey, choose a level, and type the answer on a big number pad. Every
> question is read aloud, so early readers can play too. Get it right and the
> monkeys cheer. Get it wrong and a monkey shows how the problem works, using
> bananas, number-line hops, factor trees, or an easier problem with the same
> answer. Then it is on to the next one. There is no timer and nothing is taken
> away for a wrong answer.
>
> 21 levels grow with your child:
> • Adding and taking away to 10, then to 20 with bunches of 10 bananas
> • Story problems for adding, taking away, multiplying and sharing
> • Counting by 2s up to 9s
> • Multiplying and dividing to 9 × 9
> • Breaking numbers into prime factors
> • Bigger multiplication and division, up to 50, with tricks like 14 × 5 = 7 × 10
>
> Eleven right answers finish a level and unlock the next one. Several children
> can share one tablet, each with their own monkey and progress.
>
> Made for families:
> • No ads, no in-app purchases, no accounts
> • Collects no personal information and never connects to the internet
> • Works anywhere, no Wi-Fi needed
> • Grown-up settings (press and hold the gear) to turn sounds and reading aloud on or off

## Product feature bullets

> - Every question read aloud, so children can play on their own
> - Friendly lessons with bananas and hops after a wrong answer, never a buzzer
> - 21 levels from adding to 10 up to dividing by numbers to 50
> - Separate monkey and progress for each child on the tablet
> - No ads, no purchases, no data collected, works offline

## Keywords

> math, kids math, addition, subtraction, multiplication, division, times tables, flash cards, counting, prime factors, homeschool, monkey, learning, education

## Release notes (first release)

> First release of Monkey Math: 21 levels from adding to 10 up to dividing to 50, story problems, read-aloud questions, and banana lessons that show how each problem works.

## Content rating questionnaire

Answer **No** to all mature-content questions (violence, profanity, drugs, gambling,
sexual content). Then:

| Question | Answer |
|----------|--------|
| Is the app directed at children under 13? | **Yes** |
| Does the app collect or share personal information? | **No** |
| Does the app collect location? | **No** |
| Does the app contain advertising? | **No** |
| In-app purchases? | **No** |
| Account creation or social features / user-to-user chat? | **No** |
| Does the app access the internet? | **No** (the APK has no internet permission) |

## Device support

- Target: **Fire tablets** (Fire OS 7 and later). Android 7.0 (API 24) minimum.
- Turn off Fire TV devices: the app is touch only.

## Images

| Asset | File | Status |
|-------|------|--------|
| Small icon 114 × 114 PNG | `docs/store/icon-114.png` | Ready |
| Large icon 512 × 512 PNG | `docs/store/icon-512.png` | Ready |
| Screenshots (at least 3, e.g. 1280 × 800 or 800 × 1280) | `docs/store/screenshots/` | **To do**: take on a Fire tablet or the `FireTablet` emulator. Suggested: profile picker, a level 1 question, a banana lesson, a story question, the level map. |
| Promotional image 1024 × 500 (optional) | – | Optional |

## Upload

Upload `dist/monkey-math-release.aab` (or `dist/monkey-math-release.apk`) built with
`python scripts/build_apk.py --release`. Each new upload must have a higher version
code; the build script uses the commit count, so build from a newer commit.

## Privacy policy URL

Amazon needs a public web address for `docs/privacy-policy.md`. The GitHub repo is
private, so it cannot be linked as it is. Options:

1. Make the GitHub repo public and use
   `https://github.com/tmb28054/Monkey-Math/blob/main/docs/privacy-policy.md`, or turn on
   GitHub Pages for the `docs/` folder.
2. Publish the same text on another site you own, such as a page on topazhome.net.
