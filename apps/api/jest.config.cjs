const path = require("path");

/** @type {import("jest").Config} */
module.exports = {
  rootDir: "../..",
  testEnvironment: "node",
  extensionsToTreatAsEsm: [".ts"],
  transform: {
    "^.+\\.ts$": [
      "ts-jest",
      {
        useESM: true,
        tsconfig: {
          module: "ESNext",
          moduleResolution: "Bundler",
          verbatimModuleSyntax: false,
          resolveJsonModule: true,
          strict: true,
          esModuleInterop: true,
          typeRoots: [path.join(__dirname, "node_modules/@types")],
        },
      },
    ],
  },
  testMatch: ["<rootDir>/unittests/apps/api/**/*.test.ts"],
};
