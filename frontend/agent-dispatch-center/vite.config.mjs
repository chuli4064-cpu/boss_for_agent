import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";

const projectRoot = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  cacheDir: "./node_modules/.vite",
  server: {
    host: "127.0.0.1",
    fs: {
      strict: true,
      allow: [projectRoot],
    },
  },
  optimizeDeps: {
    noDiscovery: true,
    include: [],
    esbuildOptions: {
      absWorkingDir: projectRoot,
      tsconfigRaw: {
        compilerOptions: {},
      },
    },
  },
});
