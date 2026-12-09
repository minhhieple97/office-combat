import { FlatCompat } from "@eslint/eslintrc";
import { fileURLToPath } from "node:url";

const compat = new FlatCompat({ baseDirectory: fileURLToPath(new URL(".", import.meta.url)) });
const domainSibling = "entities|value-objects|engine|errors|ports";
const restrictedSyntax = [
  "error",
  { selector: "ImportExpression", message: "Core imports must be statically enforceable." },
  { selector: "CallExpression[callee.name='require']", message: "Use static imports in the core." },
  { selector: "TSImportEqualsDeclaration", message: "Use static imports in the core." },
  { selector: "TSImportType", message: "Use static type imports in the core." },
];

const config = [
  { ignores: [".audit/**", ".next/**", ".open-next/**", ".wrangler/**", "coverage/**", "playwright-report/**", "next-env.d.ts", "src/types/cloudflare-env.d.ts"] },
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    files: ["**/*.{ts,tsx}"],
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/ban-ts-comment": ["error", { "ts-ignore": true, "ts-nocheck": true }],
    },
  },
  {
    files: ["src/domain/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", { patterns: [
        { regex: "^(?!(?:\\./|@/domain/|\\.\\./(?:" + domainSibling + ")/))|(?:^|/)\\.\\.(?:/|$)(?<!^\\.\\./)", message: "Domain may only import pure domain modules." },
      ] }],
      "no-restricted-syntax": restrictedSyntax,
    },
  },
  {
    files: ["src/application/**/*.{ts,tsx}"],
    ignores: ["src/application/container.ts"],
    rules: {
      "no-restricted-imports": ["error", { patterns: [
        { regex: "^(?!(?:\\./|\\.\\./|@/(?:domain|application)/|zod$))|(?:^|/)(?:app|infrastructure|modules|components)(?:/|$)|(?:^|/)container(?:\\.[a-z]+)?$", message: "Application may only import application, domain, or Zod modules." },
      ] }],
      "no-restricted-syntax": restrictedSyntax,
    },
  },
];

export default config;
