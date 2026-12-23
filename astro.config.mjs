import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://arthur-galvao.github.io",
  i18n: { defaultLocale: "pt-br", locales: ["pt-br", "en"] },
  build: { inlineStylesheets: "always" },
});
