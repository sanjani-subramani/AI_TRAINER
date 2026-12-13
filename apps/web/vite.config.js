import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

const LOCAL_BACKEND_URL = "http://localhost:8081";

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const proxyTarget = env.VITE_API_PROXY_TARGET || LOCAL_BACKEND_URL;

  return {
    plugins: [react()],
    publicDir: "./static",
    base: "./",
    server: {
      proxy: {
        "/api": {
          target: proxyTarget,
          changeOrigin: true,
        },
        "/page": {
          target: proxyTarget,
          changeOrigin: true,
        },
        "/actuator": {
          target: proxyTarget,
          changeOrigin: true,
        },
        "/ai": {
          target: proxyTarget,
          changeOrigin: true,
        },
        // TRAINING CLONE: AI Trainer endpoints of the clone backend
        "/trainer": {
          target: proxyTarget,
          changeOrigin: true,
        },
      },
    },
  };
});
