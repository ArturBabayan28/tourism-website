import tailwindcss from "@tailwindcss/vite";

export default defineNuxtConfig({
  compatibilityDate: "2026-11-28",
  devtools: { enabled: true },
  css: ["maplibre-gl/dist/maplibre-gl.css", "~/assets/css/main.css"],
  runtimeConfig: {
    public: {
      apiBase: "http://localhost:3001",
    },
  },
  app: {
    head: {
      htmlAttrs: { lang: "en" },
      title: "Places in Armenia",
      meta: [
        {
          name: "viewport",
          content: "width=device-width, initial-scale=1, viewport-fit=cover",
        },
        {
          name: "description",
          content: "A catalog of places to visit in Armenia.",
        },
      ],
    },
  },
  vite: {
    plugins: [tailwindcss()],
    optimizeDeps: {
      exclude: ["maplibre-gl"],
    },
  },
});
