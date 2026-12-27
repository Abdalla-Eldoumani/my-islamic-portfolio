import nextCoreWebVitals from "eslint-config-next/core-web-vitals";

const config = [
  {
    ignores: [".next/**", "out/**", "node_modules/**", "public/js/**"],
  },
  ...nextCoreWebVitals,
];

export default config;
