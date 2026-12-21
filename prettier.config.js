/** @type {import("prettier").Config} */
export default {
  printWidth: 100,
  trailingComma: "all",
  semi: true,
  singleQuote: false,
  plugins: ["prettier-plugin-packagejson", "@ianvs/prettier-plugin-sort-imports"],
  importOrder: ["<BUILTIN_MODULES>", "<THIRD_PARTY_MODULES>", "", "^[.]"],
};
