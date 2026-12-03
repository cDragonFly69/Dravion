import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { createHighlighter } from "shiki";

const here = fileURLToPath(new URL(".", import.meta.url));
const root = resolve(here, "../../../..");
const orca = resolve(root, "platforms/orca/src/renderer/src");
const files = [
  "apps/desktop-client/renderer/conversation-tabs-state.ts",
  "apps/desktop-client/renderer/conversation-tabs.tsx",
  "apps/desktop-client/renderer/composer.css",
  "apps/desktop-client/shared/composer-workspace.ts",
  "docs/reports/2026-11-26-bot-scoped-tabs.md",
];

const entries = await Promise.all(files.map(async path => [path, await readFile(resolve(root, path), "utf8")]));
// Precompute syntax colors so the offline file viewer never has to load a grammar.
const themes = { light: "github-light-default", dark: "github-dark-default" };
const highlighter = await createHighlighter({ themes: Object.values(themes), langs: ["ts", "tsx", "css", "markdown"] });
const colors = new Map();
const highlighted = Object.fromEntries(entries.map(([path, source]) => {
  const extension = path.split(".").at(-1);
  const lines = highlighter.codeToTokensWithThemes(source.trimEnd(), { lang: extension === "md" ? "markdown" : extension, themes });
  return [path, lines.map(line => line.map(({ content, variants }) => {
    const color = `light-dark(${variants.light.color}, ${variants.dark.color})`;
    if (!colors.has(color)) colors.set(color, colors.size);
    return [content, colors.get(color)];
  }))];
}));
highlighter.dispose();
const result = await build({
  entryPoints: [resolve(here, "workspace.tsx")],
  outfile: resolve(here, "preview.js"),
  bundle: true,
  write: false,
  minify: true,
  format: "iife",
  charset: "utf8",
  jsx: "automatic",
  tsconfig: resolve(root, "apps/desktop-client/tsconfig.json"),
  alias: { "@/lib/class-names": resolve(orca, "lib/class-names.ts") },
  define: { "process.env.NODE_ENV": '"production"' },
  loader: { ".svg": "dataurl", ".png": "dataurl", ".woff2": "dataurl" },
  plugins: [{
    name: "preview-source-files",
    setup(builder) {
      builder.onResolve({ filter: /^preview:files$/ }, () => ({ path: "files", namespace: "preview" }));
      builder.onLoad({ filter: /.*/, namespace: "preview" }, () => ({ contents: JSON.stringify({ files: highlighted, colors: [...colors.keys()] }), loader: "json" }));
    },
  }],
});

const script = result.outputFiles.find(file => file.path.endsWith(".js")).text.replaceAll(/<\/script/gi, "<\\/script");
const css = result.outputFiles.find(file => file.path.endsWith(".css")).text;
const noticePaths = ["LICENSE", "platforms/orca/LICENSE", "third_party/openmausbot-ui/LICENSE",
  "third_party/openmausbot-ui/NOTICE", "third_party/geist-font/OFL.txt", "assets/brand/providers/NOTICE.md",
  "node_modules/react/LICENSE", "node_modules/react-dom/LICENSE", "node_modules/scheduler/LICENSE",
  "node_modules/lucide-react/LICENSE", "node_modules/clsx/license", "node_modules/tailwind-merge/LICENSE.md"];
const notices = await Promise.all(noticePaths.map(async path => [path, await readFile(resolve(root, path), "utf8")]));
const html = `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:; connect-src 'none'">
<title>Orca · Dravion 工作区预览</title><style>${css}</style></head>
<body><div id="root"></div><script type="application/json" id="source-notices">${JSON.stringify(Object.fromEntries(notices)).replaceAll("<", "\\u003c")}</script><script>${script}</script></body></html>`;
await writeFile(resolve(here, "index.html"), html);
console.log(`Built offline preview with ${entries.length} source files (${Buffer.byteLength(html)} bytes).`);
