/**
 * Coverage rule: 100% of statements, branches, functions and lines
 * (see .kiro/steering/coverage.md). The build fails below that.
 */
module.exports = {
  testEnvironment: 'node',
  testMatch: ['**/__tests__/**/*.test.ts'],
  transform: {
    '^.+\\.tsx?$': ['ts-jest', { tsconfig: 'tsconfig.jest.json', diagnostics: true }],
  },
  moduleNameMapper: {
    '\\.(wav|mp3|png)$': '<rootDir>/__tests__/assetStub.js',
  },
  collectCoverage: true,
  collectCoverageFrom: ['src/**/*.ts', '!src/**/*.d.ts'],
  coverageReporters: ['text', 'text-summary'],
  coverageThreshold: {
    global: { statements: 100, branches: 100, functions: 100, lines: 100 },
  },
};
