module.exports = {
  preset: '@react-native/jest-preset',
  testPathIgnorePatterns: ['/node_modules/', '<rootDir>/web/', '<rootDir>/lumora-ai/'],
  modulePathIgnorePatterns: ['<rootDir>/web/', '<rootDir>/lumora-ai/'],
  setupFiles: ['./jest.setup.js'],
  // The first render compiles the whole app, which can take longer than the 5s default on slow machines.
  testTimeout: 60000,
};
