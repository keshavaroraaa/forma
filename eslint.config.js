import react from "eslint-plugin-react";
import globals from "globals";
export default [
  {
    files: ["**/*.{js,jsx}"],
    plugins: { react },
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    rules: {
      "no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
      "no-undef": "error",
      "react/jsx-uses-vars": "error",
      "no-unreachable": "error",
    },
  },
];
