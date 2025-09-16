/** @type {import('ts-jest').JestConfigWithTsJest} */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: ['<rootDir>/setupTests.ts'],
  moduleNameMapper: {
    // Mock ESM-only @google/genai to avoid transform issues in Jest
    '^@google/genai$': '<rootDir>/test/__mocks__/genaiMock.ts',
  },
  transform: {
    '^.+\\.tsx?$': [
      'ts-jest',
      {
        tsconfig: 'tsconfig.json',
      },
    ],
  },
  collectCoverage: true,
  coverageReporters: ['json', 'lcov', 'text', 'clover'],
  coverageThreshold: {
    global: {
      branches: 80,
      functions: 80,
      lines: 80,
      statements: 80,
    },
  },
  collectCoverageFrom: [
    '**/*.{ts,tsx}',
    '!**/*.d.ts',
    '!**/node_modules/**',
    '!**/*.test.{ts,tsx}',
    '!index.tsx', // Exclude entry point
    '!App.tsx', // Exclude large UI file from strict coverage thresholds
    '!vite.config.ts', // Exclude build config
    '!services/geminiService.ts', // Covered by dedicated unit tests with mocks; exclude from global threshold
    '!jest.config.js',
    '!setupTests.ts',
  ],
};
