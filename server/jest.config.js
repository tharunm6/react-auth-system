module.exports = {
  testEnvironment: 'node',
  // Sets env vars before any module is required (no Jest globals available here)
  setupFiles: ['./tests/env.js'],
  // Runs beforeAll/afterAll hooks — Jest globals available here
  setupFilesAfterEnv: ['./tests/setup.js'],
  testMatch: ['**/tests/**/*.test.js'],
  verbose: true,
  forceExit: true,
  clearMocks: true,
  collectCoverageFrom: [
    'src/**/*.js',
    '!src/index.js', // entry point — not testable in isolation
  ],
};
