/** @type {import('jest').Config} */
export default {
  testEnvironment: "node",
  setupFiles: ["<rootDir>/jest.setup.mjs"],
  testMatch: ["<rootDir>/dist-test/__tests__/**/*.test.js"],
  transform: {},
};
