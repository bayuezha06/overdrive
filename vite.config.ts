import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
export default defineConfig({
  root: "apps/client",
  plugins: [vue()],
  build: { outDir: "../../dist/web", emptyOutDir: true },
  server: { fs: { allow: [process.cwd()] } },
});
