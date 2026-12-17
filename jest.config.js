const path = require('path');

const setupEnv = path.join(__dirname, 'test', 'setup-env.js');

const apps = [
  'auth-ms',
  'client-gateway',
  'orders-ms',
  'payments-ms',
  'products-ms',
];

const appProjects = apps.map((app) => ({
  displayName: app,
  rootDir: `apps/${app}`,
  testEnvironment: 'node',
  testRegex: '.*\\.spec\\.ts$',
  moduleFileExtensions: ['js', 'json', 'ts'],
  transform: {
    '^.+\\.ts$': [
      'ts-jest',
      { tsconfig: path.join(__dirname, 'apps', app, 'tsconfig.app.json') },
    ],
  },
  setupFiles: [setupEnv],
  moduleNameMapper: {
    '^src/(.*)$': '<rootDir>/src/$1',
    '^@app/common(|/.*)$': '<rootDir>/../../libs/common/src/$1',
    '^@app/nats(|/.*)$': '<rootDir>/../../libs/nats/src/$1',
    '^@app/config(|/.*)$': '<rootDir>/../../libs/config/src/$1',
  },
  collectCoverageFrom: [
    'src/**/*.(t|j)s',
    '!src/main.ts',
    '!src/**/*.module.ts',
    '!src/**/dto/**',
    '!src/**/entities/**',
    '!src/**/interfaces/**',
    '!src/**/decorators/**',
    '!src/**/config/**',
    '!src/**/enums/**',
    '!src/**/transports/**',
    '!src/**/transport/**',
  ],
}));

const libsProject = {
  displayName: 'libs',
  rootDir: 'libs',
  testEnvironment: 'node',
  testRegex: '.*\\.spec\\.ts$',
  moduleFileExtensions: ['js', 'json', 'ts'],
  transform: {
    '^.+\\.ts$': [
      'ts-jest',
      { tsconfig: path.join(__dirname, 'tsconfig.json') },
    ],
  },
  setupFiles: [setupEnv],
  moduleNameMapper: {
    '^@app/common(|/.*)$': '<rootDir>/common/src/$1',
    '^@app/nats(|/.*)$': '<rootDir>/nats/src/$1',
    '^@app/config(|/.*)$': '<rootDir>/config/src/$1',
  },
  collectCoverageFrom: [
    'common/src/**/*.(t|j)s',
    'nats/src/**/*.(t|j)s',
    'config/src/**/*.(t|j)s',
    '!**/*.module.ts',
  ],
};

module.exports = {
  rootDir: __dirname,
  projects: [...appProjects, libsProject],
  coverageDirectory: '<rootDir>/coverage',
  coverageReporters: ['text', 'lcov'],
  coverageThreshold: {
    global: {
      statements: 95,
      branches: 90,
      functions: 90,
      lines: 95,
    },
  },
};
