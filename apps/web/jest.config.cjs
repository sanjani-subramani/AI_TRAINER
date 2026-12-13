module.exports = {
  testEnvironment: "jsdom",
  setupFilesAfterEnv: ["<rootDir>/src/test/setupTests.js"],
  transform: {
    "^.+\\.(js|jsx)$": "babel-jest",
  },
  moduleNameMapper: {
    "\\.(css|less|sass|scss)$": "<rootDir>/src/test/styleMock.js",
    "\\.(gif|ttf|eot|svg|png|jpg|jpeg|webp)$": "<rootDir>/src/test/fileMock.js",
  },
  testMatch: ["**/?(*.)+(test|spec).[jt]s?(x)"],
  reporters: [
    "default",
    [
      "jest-html-reporter",
      {
        pageTitle: "ReactJS Jest Test Report",
        outputPath: "./test-report/jest-report.html",
        includeFailureMsg: true,
        includeSuiteFailure: true,
      },
    ],
  ],
  collectCoverage: true,
  coverageDirectory: "coverage",
  coverageReporters: ["text", "html", "lcov"],
};
