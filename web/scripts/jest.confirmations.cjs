module.exports = {
  rootDir: '..',
  testEnvironment: 'node',
  testMatch: ['<rootDir>/src/components/__tests__/LogoutButton.test.tsx'],
  transform: {'^.+\\.[jt]sx?$': ['../node_modules/babel-jest', {configFile: `${__dirname}/../../babel.config.js`}]},
  moduleNameMapper: {
    '^react$': '<rootDir>/../node_modules/react',
    '^react-test-renderer$': '<rootDir>/../node_modules/react-test-renderer',
    '^@/(.*)$': '<rootDir>/src/$1',
    '\\.module\\.css$': '<rootDir>/scripts/test-css.cjs',
  },
};
