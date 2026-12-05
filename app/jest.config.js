/**
 * Coverage rule: 100% of statements, branches, functions and lines
 * (see .kiro/steering/coverage.md). The test run fails below that.
 *
 * Two projects:
 *  - logic: plain TypeScript in Node (engine, lessons, store, wrappers).
 *  - ui: React Native components rendered with jest-expo and Testing Library.
 *
 * `npm test` runs `tsc --noEmit` first, because Babel does not check types.
 */
module.exports = {
  projects: [
    {
      displayName: 'logic',
      testEnvironment: 'node',
      testMatch: ['<rootDir>/__tests__/**/*.test.ts'],
      // Both projects compile with Babel, as the app does, so coverage from the two
      // runs lines up and merges. Types are checked by `tsc` in `npm test`.
      transform: { '^.+\\.tsx?$': 'babel-jest' },
      moduleNameMapper: { '\\.(wav|mp3|png)$': '<rootDir>/__tests__/assetStub.js' },
    },
    {
      displayName: 'ui',
      preset: 'jest-expo',
      testMatch: ['<rootDir>/__tests__/**/*.test.tsx'],
      setupFilesAfterEnv: ['<rootDir>/__tests__/ui/setup.ts'],
    },
  ],
  collectCoverage: true,
  collectCoverageFrom: ['src/**/*.{ts,tsx}', 'App.tsx', 'plugins/**/*.js', '!src/**/*.d.ts'],
  coverageReporters: ['text', 'text-summary'],
  coverageThreshold: {
    global: { statements: 100, branches: 100, functions: 100, lines: 100 },
  },
};
