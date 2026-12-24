import { FlatCompat } from "@eslint/eslintrc";

const compat = new FlatCompat({
  baseDirectory: import.meta.dirname,
});

const eslintConfig = [
  { ignores: ["cloudflare/.wrangler/**", "cloudflare/.assets/**"] },
  ...compat.extends("next/core-web-vitals"),
];

export default eslintConfig;
