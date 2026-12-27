// Vite setup: React, Tailwind and a dev proxy to the backend.
// Used by the root dev and build scripts.
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Change the port here if PORT differs in .env
    proxy: { "/api": "http://localhost:4000", "/ws": { target: "ws://localhost:4000", ws: true } },
  },
});
