import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { createHash } from "node:crypto";
import { localTranslation } from "../host/local-translation";
import type { NativeRole, NativeConnection } from "../shared/native-snapshot";
import { protectTranslation, restoreTranslation, translationPrompt } from "../shared/translation";

const root = resolve(import.meta.dirname, "../../.."), worker = process.env.DRAVION_SMOKE_TRANSLATION_WORKER ?? join(root, "apps/desktop-client/local-translation/worker.py");
const directory = process.env.DRAVION_SMOKE_LOCAL_TRANSLATION_DIR ?? join(homedir(), "Library/Application Support/Dravion/translation/qwen3-4b-2507");
const output = resolve(process.env.DRAVION_SMOKE_OUTPUT ?? join(root, "docs/reports/assets/2026-11-21-muyu-translation-service/local-model-smoke"));
const service = await localTranslation({ directory, worker }).resolve({} as NativeRole, {} as NativeConnection);
const examples = [
  { from: "zh-CN" as const, to: "en" as const, text: "如果文件不存在，请显示错误，不要自动创建空文件。" },
  { from: "en" as const, to: "zh-CN" as const, text: "This change fixes a race condition in the cache invalidation logic." },
  { from: "zh-CN" as const, to: "en" as const, text: "请检查 `src/auth.ts` 中的登录逻辑，不要修改 API 密钥。\n文档：https://example.test/auth" },
  { from: "en" as const, to: "zh-CN" as const, text: "## Result\n- The request timed out after 30 seconds.\n- Your draft has been preserved.\n```ts\nconst timeout = 30;\n```" },
];
const results: unknown[] = [];
await mkdir(output, { recursive: true });
try {
  for (const example of examples) {
    const started = performance.now(); let partialEvents = 0;
    const result = await service.translate(translationPrompt(example.text, example.from, example.to), AbortSignal.timeout(50_000), () => partialEvents++);
    const text = restoreTranslation(result, protectTranslation(example.text).values);
    assert.ok(text.trim() && text !== example.text); assert.ok(partialEvents > 0);
    if (example.text.includes("race condition")) { assert.match(text, /竞态|竞争/); assert.doesNotMatch(text, /种族/); }
    if (example.text.startsWith("##")) { assert.ok(text.startsWith("##")); assert.equal(text.split("\n").filter(line => line.startsWith("- ")).length, 2); }
    results.push({ ...example, translated: text, seconds: +( (performance.now() - started) / 1000 ).toFixed(3), partialEvents });
    console.log(JSON.stringify(results.at(-1)));
  }
  await writeFile(join(output, "results.json"), JSON.stringify({ passed: true, model: service.model, samples: results,
    remoteModelCalls: 0, offlinePolicy: "worker audit hook rejects socket.connect, socket.bind and socket.getaddrinfo; local files only",
    workerSHA256: createHash("sha256").update(await readFile(worker)).digest("hex") }, null, 2) + "\n");
} catch (error) {
  await writeFile(join(output, "failure.json"), JSON.stringify({ passed: false, error: String(error), samples: results }, null, 2) + "\n");
  throw error;
}
