# Google Play listing

Everything to enter in the Google Play Console for Oban Learns Math 1.4.0.
Labels in the console change from time to time; look for the nearest match.

## Build to upload

| Item | Value |
|------|-------|
| File | `dist/oban-learns-math-release.aab` (build with `python scripts/build_apk.py --release`) |
| Package name | `net.botthouse.monkeymath` (kept from before the rename; users never see it; permanent once uploaded) |
| Version | 1.4.0, version code = commit count (printed by the build) |
| Target API | 36 (Android 16), as Play requires for new apps |
| 16 KB page sizes | Supported: all 22 arm64 native libraries are 16 KB aligned (checked 2026-12-06) |
| App signing | **Play App Signing, Google-generated key.** The key in `~/.monkeymath/` is the **upload key** (the same key as for Amazon). SHA-256 `23:8C:15:A5:84:DE:1F:32:10:34:68:1B:6B:71:BB:11:AD:62:EA:A7:89:A9:E5:1F:BE:5B:FF:38:8F:25:9E:A8` |

## Create app

| Field | Value |
|-------|-------|
| App name | Oban Learns Math |
| Default language | English (United States) |
| App or game | App |
| Free or paid | Free |
| Declarations | Tick the Developer Program Policies and US export laws boxes |

## Main store listing

**App name:** `Oban Learns Math`

**Short description** (80 characters max; this is 76):

> Flash-card math for kids, with Oban's banana lessons that show how it works.

**Full description** (4,000 max; this is 1487). Paste everything inside the box:

```text
Oban Learns Math turns math flash cards into a friendly game a child can play alone.

Pick a face, choose a level, and type the answer on a big number pad. Every question is read aloud, so early readers can play too. Get it right and Oban cheers. Get it wrong and Oban shows how the problem works, using bananas, number-line hops, factor trees, or an easier problem with the same answer. When the child is ready, they tap Continue for the next one. There is no timer and nothing is taken away for a wrong answer.

Before playing, children can watch a short cartoon story about Oban heading off to school. Grown-ups choose for each child whether it plays every time, once a day, or never.

21 levels grow with your child:
• Adding and taking away to 10, then to 20 with bunches of 10 bananas
• Story problems for adding, taking away, multiplying and sharing
• Counting by 2s up to 9s
• Multiplying and dividing to 9 × 9
• Breaking numbers into prime factors
• Bigger multiplication and division, up to 50, with tricks like 14 × 5 = 7 × 10

Eleven right answers finish a level and unlock the next one. Several children can share one tablet. Each child picks one of 36 faces, including Christmas faces in December, and keeps their own progress.

Made for families:
• No ads, no in-app purchases, no accounts
• Collects no personal information and never connects to the internet
• Works anywhere, no Wi-Fi needed
• Grown-up settings (press and hold the gear) for sounds, reading aloud, and Oban's story
```

**Graphics**

| Asset | File | Play requirement |
|-------|------|------------------|
| App icon | `docs/store/icon-512.png` | 512 × 512 PNG |
| Feature graphic | `docs/store/feature-graphic.png` | 1024 × 500, required |
| Phone screenshots | `docs/store/screenshots/phone/1-…8-….png` | 2-8, 1080 × 1920 |
| 7-inch tablet screenshots | `docs/store/screenshots/tablet-7in/1-…8-….png` | up to 8, 9:16, sides 320-3,840 px. These are 1080 × 1920 (Fire 7 size, 600 dp wide) |
| 10-inch tablet screenshots | `docs/store/screenshots/tablet-10in/1-…8-….png` | up to 8, 9:16, sides 1,080-7,680 px. These are 1440 × 2560 (10-inch size, 823 dp wide) |

The Fire tablet set in `docs/store/screenshots/tablet/` is 1200 × 1920 (10:16), which Play
does not accept for tablets; keep it for Amazon.

Leave the promo video empty.

## Store settings

| Field | Value |
|-------|-------|
| App category | Education |
| Tags | Math, Learning, Kids (pick the closest offered) |
| Email | topaz@topazhome.net |
| Website | https://github.com/tmb28054/Oban-Learns-Math |
| Phone | Leave empty |
| External marketing | Off is fine |

## App content (Policy → App content)

| Section | Answer |
|---------|--------|
| Privacy policy | https://github.com/tmb28054/Oban-Learns-Math/blob/main/docs/privacy-policy.md |
| App access | All functionality is available without special access (no login) |
| Ads | No, the app does not contain ads |
| Content rating | Start the IARC questionnaire. Email topaz@topazhome.net. Category: **Reference, News, or Educational**. Answer **No** to every question about violence, fear, sexuality, language, drugs, gambling, user interaction, sharing location, purchases and unrestricted internet. Expected rating: Everyone / PEGI 3. |
| Target audience | **Ages 6-8 and 9-12** (see the note below). The app is designed for children, so it is a Families app. |
| Appeal to children | Yes (already implied by the age groups) |
| Families policy | Accept. The app has no ads, no ad or analytics SDKs, no advertising ID, no personal data, and no network access. |
| Data safety | **Does your app collect or share any of the required user data types? No.** Everything is stored only on the device and never leaves it. |
| Government app | No |
| Financial features | None |
| Health | None |
| News app | No |

**Target audience note.** Level 1 (adding to 10) suits five-year-olds too, and every
question is read aloud. Adding **Ages 5 and under** is allowed; it only means a stricter
review of the listing for very young children. Choose what matches your intended players.

## Teacher Approved (optional)

After the app is live, Play may review Families apps for **Teacher Approved**, which can
show it in the Kids tab. Nothing extra is needed beyond a good listing.

## Testing track (required for new personal accounts)

New personal developer accounts must run a **closed test with at least 12 testers opted
in for 14 days in a row** before they can publish to Production.

1. Testing → Closed testing → Create track (for example "Family testers").
2. Testers: create an email list, or a Google Group, with 15 or more Google accounts.
   Testers need an Android phone or tablet **with Google Play** (Fire tablets do not have it).
3. Create a release on that track, upload the AAB, release name `1.4.0 (<version code>)`, and paste these
   release notes (500 max):

   ```text
   <en-US>
   New: 36 faces to choose from, including 10 Christmas faces in December, and a Change face button on the level map. Oban's opening story is now a cartoon with new sounds. A clearer red Delete key, a more natural reading voice, and banana lessons that say "1 banana" instead of "1 bananas".
   </en-US>
   ```
4. Send testers the **opt-in link** from the track's Testers tab. Each must open it, choose
   **Become a tester**, then install from Play and play for a while.
5. After 14 days with 12 or more testers opted in, the Dashboard offers **Apply for
   production**. Answer the questions about the test and wait for approval.
