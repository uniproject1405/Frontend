
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const proxy = {
  // API requests
  "/api": {
    target: "http://127.0.0.1:8000",
    changeOrigin: true,
  },

  // Profile images and uploaded media
  "/media": {
    target: "http://127.0.0.1:8000",
    changeOrigin: true,
  },
};

export default defineConfig({
  plugins: [react()],
  server: {
    // Proxy backend requests
    proxy,
  },
  preview: {
    host: true,
    port: 3000,
    strictPort: true,
    allowedHosts: ["tribe.fpna.ir", "localhost", "127.0.0.1"],
    proxy,
  },
});
