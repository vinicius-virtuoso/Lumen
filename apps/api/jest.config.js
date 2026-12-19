/** Unit tests: *.spec.ts (integration specs use jest.int.config.js). */
module.exports = {
  preset: "ts-jest",
  testEnvironment: "node",
  rootDir: "src",
  testRegex: "(?<!int-)\\.spec\\.ts$",
  moduleNameMapper: { "^@lumen/shared$": "<rootDir>/../../../packages/shared/src/index.ts" },
};
