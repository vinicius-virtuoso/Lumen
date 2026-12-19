/** Integration tests: *.int-spec.ts against a real PostgreSQL (docker compose up -d db-test). */
module.exports = {
  preset: "ts-jest",
  testEnvironment: "node",
  rootDir: "src",
  testRegex: "\\.int-spec\\.ts$",
  testTimeout: 30000,
  moduleNameMapper: { "^@lumen/shared$": "<rootDir>/../../../packages/shared/src/index.ts" },
};
