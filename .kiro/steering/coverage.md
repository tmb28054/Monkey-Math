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

- Counted now: every `.ts` file under `app/src`, and every script in `scripts/`.
- **Known gap:** the React Native screens and components (`app/src/ui/*.tsx`) and `app/App.tsx` are not yet measured. They need a component-test setup (jest-expo and React Native Testing Library). Until that exists, keep logic out of `.tsx` files: put it in a `.ts` module and test it there. When the setup is added, include `**/*.tsx` in `collectCoverageFrom` and bring them to 100%.
