import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // Le projet n'utilise pas le React Compiler : cette règle (préparatoire à son adoption)
      // remonte de nombreux faux positifs sur le chargement de données classique en useEffect
      // (fetch + setState dans un .then/.finally), un schéma explicitement recommandé par
      // https://react.dev/learn/synchronizing-with-effects#fetching-data. On la laisse en avertissement.
      "react-hooks/set-state-in-effect": "warn",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Client Prisma généré (non versionné, ne doit pas être analysé/formaté par ESLint).
    "app/generated/**",
  ]),
]);

export default eslintConfig;
