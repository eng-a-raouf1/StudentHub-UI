const noUnsanitized = require("eslint-plugin-no-unsanitized");

module.exports = [
  {
    ignores: ["node_modules/**", "scratch/**", ".gemini/**", "tests/**"]
  },
  {
    files: ["assets/js/**/*.js"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "script",
      globals: {
        window: "readonly",
        document: "readonly",
        localStorage: "readonly",
        sessionStorage: "readonly",
        fetch: "readonly",
        Response: "readonly",
        FormData: "readonly",
        FileReader: "readonly",
        bootstrap: "readonly",
        StudentHub: "writable"
      }
    },
    plugins: {
      "no-unsanitized": noUnsanitized
    },
    rules: {
      "no-unsanitized/method": "error",
      "no-unsanitized/property": "warn"
    }
  }
];
