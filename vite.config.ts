import fs from "node:fs";
import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

const ROOT_CONFIG_PATH = path.resolve(__dirname, "config.json");

/**
 * Serves root config.json at /config.json in dev and emits it into dist/ on build.
 */
function vite_configJsonPlugin(): Plugin {
  return {
    name: "lzvoxd-config-json",
    configureServer(server) {
      server.middlewares.use("/config.json", (_req, res) => {
        if (!fs.existsSync(ROOT_CONFIG_PATH)) {
          res.statusCode = 404;
          res.end(JSON.stringify({ error: "config.json not found" }));
          return;
        }
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.end(fs.readFileSync(ROOT_CONFIG_PATH, "utf-8"));
      });
    },
    generateBundle() {
      if (!fs.existsSync(ROOT_CONFIG_PATH)) {
        this.error("[ERROR] Missing root config.json");
        return;
      }
      this.emitFile({
        type: "asset",
        fileName: "config.json",
        source: fs.readFileSync(ROOT_CONFIG_PATH, "utf-8"),
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), vite_configJsonPlugin()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "."),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules/react/") || id.includes("node_modules/react-dom/")) {
            return "react-vendor";
          }
          if (id.includes("node_modules/@ui-sdk/")) {
            return "ui-sdk";
          }
          if (id.includes("/pkg/liquid-glass/")) {
            return "liquid-glass";
          }
          return undefined;
        },
      },
    },
  },
});
