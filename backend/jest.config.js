module.exports = {
  testEnvironment: "node",
  verbose: true,
  clearMocks: true,
  testMatch: [
    "**/__tests__/**/*.test.js",
    "**/?(*.)+(spec|test).js"
  ],
  testPathIgnorePatterns: [
    "/node_modules/",
    "/dist/"
  ],
  passWithNoTests: true
};
