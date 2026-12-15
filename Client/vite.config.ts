import path from "path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes("node_modules")) return undefined;
          if (id.includes("/lucide-react/")) {
            return "vendor-icons";
          }
          if (id.includes("/qrcode.react/")) {
            return "vendor-qr";
          }
          if (id.includes("/zod/")) {
            return "vendor-zod";
          }
          if (id.includes("/axios/")) {
            return "vendor-http";
          }
          return undefined;
        },
      },
    },
  },
  server: {
    proxy: {
      "/api": {
        target: "http://localhost:5001",
        changeOrigin: true,
      },
    },
  },
});