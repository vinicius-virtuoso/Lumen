import js from "@eslint/js";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["**/dist/**", "**/.next/**", "**/node_modules/**", "**/drizzle/**", ".superpowers/**", "**/jest*.config.js", "**/components/motion/**", "**/components/charts/**", "**/src/lib/{audio-context,dev-warn,ease,focusable,i18n,layers,merge-refs,presence-gate,scroll-lock,sound,text-shimmer,touch,utils}.ts*", "**/src/lib/hooks/**", "**/src/lib/sounds/**"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
);
