# Code coverage: 100%

This project requires **100% test coverage**: statements, branches, functions and lines. It overrides the global 80% minimum.

## Rules

- Every change must keep coverage at 100%. A change is not complete until both test runs below pass.
- The test runners enforce the rule and fail below 100%:
  - App (TypeScript): `cd app && npm test`. Thresholds are in `app/jest.config.js`.
  - Scripts (Python): `python -m pytest` from the repo root. `--cov-branch --cov-fail-under=100` is in `pyproject.toml`.
- Do not lower the thresholds, and do not add files to coverage exclusions, without the owner's approval.
- Do not use `istanbul ignore`, `c8 ignore`, `pragma: no cover` or similar comments to skip code.
- If a line or branch cannot be reached, remove it or simplify the code so it can be tested. Explain why in a short comment when the reason is not obvious.
- Test behaviour, not just lines. A test that runs code without checking its result does not count.
- Wrap native or device-only modules (speech, audio, database, crypto) in thin modules and test them with `jest.mock` fakes.

## Scope

- Counted: every `.ts` and `.tsx` file under `app/src`, `app/App.tsx`, the Expo config plugins in `app/plugins/`, and every script in `scripts/`.
- App tests run as two Jest projects (`app/jest.config.js`), and their coverage is merged:
  - `logic`: `app/__tests__/*.test.ts` in Node.
  - `ui`: `app/__tests__/ui/*.test.tsx`, rendered with jest-expo and React Native Testing Library.
- Both projects compile with Babel so coverage lines up. `npm test` runs `tsc --noEmit` first because Babel does not check types.
- Component tests use fakes from `app/__tests__/ui/setup.ts`: speech finishes at once, audio and crypto are stubbed, safe areas use the library's mock, and Reanimated is replaced by `reanimatedFake.ts` (Reanimated 4 cannot run under Jest). When a component uses a new Reanimated API, add it to the fake.
