
export default {
  testEnvironment: "node",

  transform: {},

  testMatch: [
    "**/__tests__/**/*.test.js",
    "**/?(*.)+(spec|test).js",
  ],

  setupFilesAfterEnv: [
    "<rootDir>/tests/setup.js",
  ],

  verbose: true,

  forceExit: false,
};
