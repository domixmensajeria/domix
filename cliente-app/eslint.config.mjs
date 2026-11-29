import nextCoreWebVitals from "eslint-config-next/core-web-vitals";

const eslintConfig = [
  ...nextCoreWebVitals,
  {
    ignores: [".next/**", ".open-next/**", "node_modules/**"],
  },
];

export default eslintConfig;
