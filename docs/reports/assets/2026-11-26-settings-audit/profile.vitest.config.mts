import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import desktopConfig from "../../../../apps/desktop-client/vite.config";

export default defineConfig({
  root: fileURLToPath(new URL("../../../../", import.meta.url)),
  resolve: desktopConfig.resolve,
  define: desktopConfig.define,
  esbuild: { jsx: "automatic" },
  test: {
    include: [
      "third_party/openmausbot-ui/src/components/ProfileSettings.test.ts",
      "third_party/openmausbot-ui/src/components/AboutMeSettings.test.ts",
      "third_party/openmausbot-ui/src/components/about-me-draft.test.ts",
    ],
    environment: "happy-dom",
    fileParallelism: false,
    maxWorkers: 1,
    testTimeout: 10_000,
    hookTimeout: 10_000,
  },
});
