import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["content/**/*.ts", "scripts/**/*.ts", "src/lib/**/*.ts"],
    rules: { "@typescript-eslint/consistent-type-imports": "error" },
  },
  {
    // Plain <img> with pre-sized files: next/image would add browser JS to every page (Home's JS budget).
    files: ["src/components/**/*.tsx"],
    rules: { "@next/next/no-img-element": "off" },
  },
  {
    // Plain <a> between pages: every page is static, and next/link would ship the router to Home (JS budget).
    files: ["src/**/*.tsx"],
    rules: { "@next/next/no-html-link-for-pages": "off" },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Never linted: private notes and agent working files.
    "private/**",
    ".superpowers/**",
    // Browser checks run in CI with their own dependencies.
    "e2e/**",
  ]),
]);

export default eslintConfig;
