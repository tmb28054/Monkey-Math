# Amazon Appstore listing

Text and settings to paste into the Amazon Developer Console. Character limits are
the console's limits at the time of writing; the console shows a counter.

## App information

| Field | Value |
|-------|-------|
| App title | Oban Learns Math |
| App SKU | monkey-math (the existing Amazon entry; SKUs cannot be changed and only you see it) |
| Category | Education → Math (also suitable: Kids → Learning) |
| Package name | `net.botthouse.monkeymath` |
| Contact email | topaz@topazhome.net |
| Privacy policy URL | https://github.com/tmb28054/Oban-Learns-Math/blob/main/docs/privacy-policy.md |
| Terms of Service URL (optional) | https://github.com/tmb28054/Oban-Learns-Math/blob/main/docs/terms-of-service.md |

## Short description

> Flash-card math for kids, with Oban's banana lessons that show how it works.

## Long description

> Oban Learns Math turns math flash cards into a friendly game a child can play alone.
>
> Pick a face, choose a level, and type the answer on a big number pad. Every
> question is read aloud, so early readers can play too. Get it right and Oban
> cheers. Get it wrong and Oban shows how the problem works, using
> bananas, number-line hops, factor trees, or an easier problem with the same
> answer. When the child is ready, they tap Continue for the next one. There is no
> timer and nothing is taken away for a wrong answer.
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
> can share one tablet. Each child picks one of 36 faces, including Christmas faces
> in December, and keeps their own progress. A short cartoon story about Oban
> heading off to school can play before each session.
>
> Made for families:
> • No ads, no in-app purchases, no accounts
> • Collects no personal information and never connects to the internet
> • Works anywhere, no Wi-Fi needed
> • Grown-up settings (press and hold the gear) for sounds, reading aloud, and the story

## Product feature bullets

> - Every question read aloud, so children can play on their own
> - Friendly lessons with bananas and hops after a wrong answer, never a buzzer
> - 21 levels from adding to 10 up to dividing by numbers to 50
> - Choose from 36 faces, with separate progress for each child on the tablet
> - No ads, no purchases, no data collected, works offline

## Keywords

> math, kids math, addition, subtraction, multiplication, division, times tables, flash cards, counting, prime factors, homeschool, bananas, learning, education

## Release notes (first release)

> Oban Learns Math 1.2: 21 levels from adding to 10 up to dividing to 50, story problems, read-aloud questions, and banana lessons that show how each problem works.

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
| Screenshots, 1200 × 1920 portrait | `docs/store/screenshots/tablet/1-…png` to `8-…png` | Ready: retaken 2026-12-15 on the Fire tablet emulator (Fire HD 10 size, 800 dp wide), with the new faces and the red Delete key. |
| Promotional image 1024 × 500 (optional) | – | Optional |

## Upload

Upload `dist/oban-learns-math-release.aab` (or `dist/oban-learns-math-release.apk`) built with
`python scripts/build_apk.py --release`. Each new upload must have a higher version
code; the build script uses the commit count, so build from a newer commit.

## Privacy policy URL

The repo is public, so the policy is linked straight from GitHub:
https://github.com/tmb28054/Oban-Learns-Math/blob/main/docs/privacy-policy.md
