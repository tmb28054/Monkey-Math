# Google Play listing

Everything to enter in the Google Play Console for Monkey Knows Math 1.1.0.
Labels in the console change from time to time; look for the nearest match.

## Build to upload

| Item | Value |
|------|-------|
| File | `dist/monkey-knows-math-release.aab` (build with `python scripts/build_apk.py --release`) |
| Package name | `net.botthouse.monkeymath` (kept from before the rename; users never see it; permanent once uploaded) |
| Version | 1.1.0, version code = commit count (printed by the build) |
| Target API | 36 (Android 16), as Play requires for new apps |
| 16 KB page sizes | Supported: all 22 arm64 native libraries are 16 KB aligned (checked 2026-12-06) |
| App signing | **Play App Signing, Google-generated key.** The key in `~/.monkeymath/` is the **upload key** (the same key as for Amazon). SHA-256 `23:8C:15:A5:84:DE:1F:32:10:34:68:1B:6B:71:BB:11:AD:62:EA:A7:89:A9:E5:1F:BE:5B:FF:38:8F:25:9E:A8` |

## Create app

| Field | Value |
|-------|-------|
| App name | Monkey Knows Math |
| Default language | English (United States) |
| App or game | App |
| Free or paid | Free |
| Declarations | Tick the Developer Program Policies and US export laws boxes |

## Main store listing

**App name:** `Monkey Knows Math`

**Short description** (80 characters max; this is 77):

> Math practice for kids, with monkeys and bananas that show how problems work.

**Full description** (4,000 max): use the long description in
[store-listing.md](store-listing.md#long-description).

**Graphics**

| Asset | File | Play requirement |
|-------|------|------------------|
| App icon | `docs/store/icon-512.png` | 512 × 512 PNG |
| Feature graphic | `docs/store/feature-graphic.png` | 1024 × 500, required |
| Phone screenshots | `docs/store/screenshots/phone/1-…8-….png` | 2-8, 1080 × 1920 |
| 7-inch tablet screenshots | `docs/store/screenshots/tablet/1-…8-….png` | up to 8, 1200 × 1920 |
| 10-inch tablet screenshots | the same tablet files | up to 8, 1200 × 1920 |

Leave the promo video empty.

## Store settings

| Field | Value |
|-------|-------|
| App category | Education |
| Tags | Math, Learning, Kids (pick the closest offered) |
| Email | topaz@topazhome.net |
| Website | https://github.com/tmb28054/monkey-knows-math |
| Phone | Leave empty |
| External marketing | Off is fine |

## App content (Policy → App content)

| Section | Answer |
|---------|--------|
| Privacy policy | https://github.com/tmb28054/monkey-knows-math/blob/main/docs/privacy-policy.md |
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
3. Create a release on that track, upload the AAB, release name `1.1.0 (<version code>)`, and paste the
   release notes from [store-listing.md](store-listing.md#release-notes-first-release).
4. Send testers the **opt-in link** from the track's Testers tab. Each must open it, choose
   **Become a tester**, then install from Play and play for a while.
5. After 14 days with 12 or more testers opted in, the Dashboard offers **Apply for
   production**. Answer the questions about the test and wait for approval.
