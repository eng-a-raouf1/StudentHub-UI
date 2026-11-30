const { defineConfig } = require("@playwright/test");

module.exports = defineConfig({
  testDir: "./tests",
  timeout: 30000,
  use: {
    baseURL: "http://localhost:8080",
    headless: true,
    launchOptions: {
      executablePath:
        process.env.CI
          ? undefined
          : "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"
    }
  },
  webServer: {
    command: "npx serve -l 8080 .",
    port: 8080,
    reuseExistingServer: true
  }
});
