# Monkey Math: project facts

## Repository

- The repo is **public** on GitHub: https://github.com/tmb28054/Monkey-Math (remote `github`, branch `main`).
- Push over SSH (`git@github.com:tmb28054/Monkey-Math.git`). HTTPS has no saved login on the owner's Mac.
- Because the repo is public, never commit secrets, API keys, account IDs, signing keys or passwords, or children's real names.
  The release upload key lives in `~/.monkeymath/` and must stay out of the repo.

## Public links

- Privacy policy (used for the Amazon Appstore listing):
  https://github.com/tmb28054/Monkey-Math/blob/main/docs/privacy-policy.md
  Keep `docs/privacy-policy.md` and `app/src/privacy.ts` identical (a test checks this).

## Releases

- Version name: `expo.version` in `app/app.json` (also `app/package.json` and `pyproject.toml`). Follow semantic versioning and the changelog.
- Version code: the commit count, set by `python scripts/build_apk.py --release`. Build each Appstore upload from a newer commit.
- Store assets: `docs/store/` (icons and screenshots). Listing text: `docs/store-listing.md`.
