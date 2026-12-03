import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { build } from "vite";
import config from "../../../../../apps/desktop-client/vite.config.ts";

const output = mkdtempSync(join(tmpdir(), "dravion-duty-renderer-"));
try {
  // Use the product config without touching another thread's terminal bundle or input inventory.
  await build({ ...config, configFile: false, plugins: config.plugins.filter(plugin => plugin?.name !== "dravion-bundled-module-inventory"),
    build: { ...config.build, outDir: output, emptyOutDir: true } });
  writeFileSync(resolve(import.meta.dirname, "duty-ui-build-location.json"), JSON.stringify({ renderer: output, command: "node --import tsx duty-ui-build.mjs" }, null, 2) + "\n");
  console.log(JSON.stringify({ renderer: output, isolated: true }));
} catch (error) { rmSync(output, { recursive: true, force: true }); throw error; }
