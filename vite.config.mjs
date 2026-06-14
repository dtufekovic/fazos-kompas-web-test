import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      manifest: {
        name: "FAZOS KOMPAS",
        short_name: "KOMPAS",
        description: "Od prvog dana studija do prvog zaposlenja.",
        theme_color: "#063c25",
        background_color: "#f5f7f3",
        display: "standalone",
        icons: [
          {
            src: "/assets/fazos-logo.svg",
            sizes: "154x84",
            type: "image/svg+xml"
          }
        ]
      }
    })
  ],
  server: {
    port: 4173
  }
});
