# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- 70 more praise lines for correct answers (82 in total), so praise repeats less often.

### Changed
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
- 2026-12-03: `monkey-math` stack in account 711387107691, us-east-1. API `https://tbfvz6jo77.execute-api.us-east-1.amazonaws.com/prod`. Verified with labelled test events (nickname `SmokeTest`).

### Known gaps
- Not run on a device or emulator yet. No APK has been built.
