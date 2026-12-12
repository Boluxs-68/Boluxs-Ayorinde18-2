import firebaseRulesPlugin from "@firebase/eslint-plugin-security-rules";

export default [
  {
    ignores: ["dist/**/*", "node_modules/**/*", "src/**/*", "tests/**/*", "scripts/**/*", "contracts/**/*"],
  },
  {
    ...firebaseRulesPlugin.configs["flat/recommended"],
    rules: {
      ...firebaseRulesPlugin.configs["flat/recommended"].rules,
      "@firebase/security-rules/no-open-reads": "error",
      "@firebase/security-rules/no-open-writes": "error",
      "@firebase/security-rules/no-redundant-matches": "error",
    },
  },
];
