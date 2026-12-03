/** Offline diagnosis using the installed worker and canonical translation prompts. */
import assert from "node:assert/strict";
import { spawn, execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { createInterface } from "node:readline";
import { parseArgs } from "node:util";
import { extractFile } from "@electron/asar";
import { LOCAL_TRANSLATION_MODEL, LOCAL_TRANSLATION_REVISION } from "../host/local-translation";
import { protectTranslation, restoreTranslation, translationPrompt } from "../shared/translation";

const { values } = parseArgs({ options: { "evidence-dir": { type: "string" }, app: { type: "string", default: "/Applications/Dravion.app" },
  "model-dir": { type: "string", default: join(homedir(), "Library/Application Support/Dravion/translation/qwen3-4b-2507") } } });
assert.equal(process.platform, "darwin", "RSS units and the installed MLX runtime require macOS");
assert.ok(values["evidence-dir"], "--evidence-dir must name a new directory");
const output = resolve(values["evidence-dir"]!), directory = resolve(values["model-dir"]!);
const worker = join(resolve(values.app!), "Contents/Resources/dravion/translation/worker.py");
const python = join(directory, "runtime/bin/python3"), model = join(directory, "model");
const profiler = join(import.meta.dirname, "profile-translation-worker.py");
const OFFLINE_ENV = { PATH: "/usr/bin:/bin", LANG: "en_US.UTF-8", HF_HUB_OFFLINE: "1", TRANSFORMERS_OFFLINE: "1", HF_HUB_DISABLE_TELEMETRY: "1" };
const PROCESS_TIMEOUT_MS = 50_000, MEMORY_SAMPLE_MS = 100, MAX_STREAM_BYTES = 4_000_000;
const TERMINATE_GRACE_MS = 1_000, MAX_DIAGNOSTIC_CHARACTERS = 4_000;
const cases = [
  { name: "short-zh", from: "zh-CN" as const, to: "en" as const, text: "请检查登录逻辑，保留已有配置，不要修改 API 密钥。" },
  { name: "short-en", from: "en" as const, to: "zh-CN" as const, text: "This change fixes a race condition in the cache invalidation logic." },
  { name: "reply-en", from: "en" as const, to: "zh-CN" as const, text: "## Result\nThe translation service runs independently of the chat model. Your original message is preserved, and the translated version is sent only after the complete result has been validated. If translation fails, the draft remains available and you can retry.\n\n## Verification\n- The cache shares identical requests and preserves successful translations.\n- Cancelling a request terminates its Python process before another translation starts.\n- Paths such as `src/auth.ts`, code blocks, and links remain unchanged.\n- This test uses synthetic text and does not send any content to a remote API.\n\n```ts\nconst timeout = 30;\n```\nDocumentation: https://example.test/translation" },
];
const sha = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");
function installedWorkers() {
  // macOS Python can replace the venv executable with its framework launcher.
  const pythonPIDs = new Set(execFileSync("ps", ["-axc", "-o", "pid=,command="], { encoding: "utf8" }).split("\n").flatMap(line => {
    const match = /^\s*(\d+)\s+python(?:\d+(?:\.\d+)?)?\s*$/i.exec(line);
    return match ? [+match[1]!] : [];
  }));
  return execFileSync("ps", ["-axww", "-o", "pid=,ppid=,rss=,args="], { encoding: "utf8" }).split("\n").flatMap(line => {
    const match = /^\s*(\d+)\s+(\d+)\s+(\d+)\s+(.+)$/.exec(line);
    if (!match || !pythonPIDs.has(+match[1]!) || !match[4]!.includes(worker)) return [];
    return [{ pid: +match[1]!, parentPID: +match[2]!, rssBytes: +match[3]! * 1024 }];
  });
}
type Measurement = { seconds: number; firstPartialSeconds?: number; sampledPeakRSSBytes: number; texts: string[]; metrics: Record<string, unknown>[] };
function measure(script: string, requests: { prompt: string }[], profiled = false, reuse = false): Promise<Measurement> {
  return new Promise((resolveResult, reject) => {
    const started = performance.now();
    const args = profiled ? ["--worker", worker, "--model", model, ...(reuse ? ["--reuse"] : [])] : ["--model", model];
    const child = spawn(python, ["-I", "-B", "-u", script, ...args], { env: OFFLINE_ENV, stdio: "pipe" });
    const texts: string[] = [], metrics: Record<string, unknown>[] = [];
    let firstPartialSeconds: number | undefined, peakRSS = 0, bytes = 0, failure: Error | undefined, diagnostic = "";
    let force: NodeJS.Timeout | undefined;
    const fail = (error: Error) => {
      if (failure) return;
      failure = error; child.kill("SIGTERM");
      force = setTimeout(() => child.kill("SIGKILL"), TERMINATE_GRACE_MS);
    };
    const interrupted = () => fail(new Error("Diagnostic interrupted"));
    process.once("SIGINT", interrupted); process.once("SIGTERM", interrupted);
    const timeout = setTimeout(() => fail(new Error("Translation exceeded the 50 second process limit")), PROCESS_TIMEOUT_MS);
    const sample = setInterval(() => {
      if (!child.pid) return;
      try {
        const rss = execFileSync("ps", ["-o", "rss=", "-p", String(child.pid)], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
        if (rss) peakRSS = Math.max(peakRSS, Number(rss) * 1024);
      } catch (error) {
        // ps exits 1 when the measured process has just exited.
        if ((error as { status?: number }).status !== 1) fail(error as Error);
      }
    }, MEMORY_SAMPLE_MS);
    const lines = createInterface({ input: child.stdout, crlfDelay: Infinity });
    lines.on("line", line => {
      try {
        const event = JSON.parse(line);
        if (event.event === "partial" && typeof event.text === "string") firstPartialSeconds ??= (performance.now() - started) / 1000;
        else if (event.event === "done" && typeof event.text === "string" && event.text.trim()) texts.push(event.text);
        else throw new Error("Worker returned an invalid or unsuccessful event: " + event.event);
      } catch (error) { fail(error as Error); }
    });
    const diagnostics = createInterface({ input: child.stderr, crlfDelay: Infinity });
    diagnostics.on("line", line => {
      if (profiled && line.startsWith('{"event": "metrics"')) {
        try { metrics.push(JSON.parse(line)); } catch (error) { fail(error as Error); }
      } else diagnostic = (diagnostic + line + "\n").slice(-MAX_DIAGNOSTIC_CHARACTERS);
    });
    for (const stream of [child.stdout, child.stderr]) stream.on("data", (data: Buffer) => {
      bytes += data.length; if (bytes > MAX_STREAM_BYTES) fail(new Error("Diagnostic stream exceeded its limit"));
    });
    child.on("error", fail); child.stdin.on("error", fail);
    child.on("close", code => {
      clearInterval(sample); clearTimeout(timeout); clearTimeout(force); lines.close(); diagnostics.close();
      process.removeListener("SIGINT", interrupted); process.removeListener("SIGTERM", interrupted);
      if (failure) reject(failure);
      else if (code !== 0 || texts.length !== requests.length || (profiled && metrics.length !== requests.length))
        reject(new Error("Worker did not complete all diagnostic requests: " + diagnostic));
      else resolveResult({ seconds: (performance.now() - started) / 1000, firstPartialSeconds, sampledPeakRSSBytes: peakRSS, texts, metrics });
    });
    child.stdin.end(JSON.stringify(profiled ? requests : requests[0]) + "\n");
  });
}

await mkdir(dirname(output), { recursive: true });
await mkdir(output, { recursive: false });
const results: { mode: string; name: string; translated: string; measurement: Measurement }[] = [];
try {
  const installedWorker = await readFile(worker), sourceWorker = await readFile(join(import.meta.dirname, "../local-translation/worker.py"));
  assert.equal(sha(installedWorker), sha(sourceWorker), "Installed worker differs from the worker used to interpret these metrics");
  const ready = JSON.parse(await readFile(join(directory, "ready.json"), "utf8"));
  assert.equal(ready.model, LOCAL_TRANSLATION_MODEL); assert.equal(ready.revision, LOCAL_TRANSLATION_REVISION);
  const before = installedWorkers(); assert.equal(before.length, 0, "Wait for the current translation before profiling");
  const entry = extractFile(join(resolve(values.app!), "Contents/Resources/app.asar"), "dist/electron/main.cjs");
  assert.ok(entry.toString().includes("Dravion/translation/qwen3-4b-2507") && entry.toString().includes("dravion/translation/worker.py"));
  const weightHash = createHash("sha256"); let weightBytes = 0;
  for await (const chunk of createReadStream(join(model, "model.safetensors"))) { weightHash.update(chunk); weightBytes += chunk.length; }
  const metadata = { startedAt: new Date().toISOString(), app: resolve(values.app!), directory, ready,
    chip: execFileSync("sysctl", ["-n", "machdep.cpu.brand_string"], { encoding: "utf8" }).trim(),
    physicalMemoryBytes: +execFileSync("sysctl", ["-n", "hw.memsize"], { encoding: "utf8" }),
    workerSHA256: sha(installedWorker), entrySHA256: sha(entry), weightSHA256: weightHash.digest("hex"), weightBytes,
    installedWorkersBefore: before, memorySampleMilliseconds: MEMORY_SAMPLE_MS,
    protocol: "baseline executes installed worker unchanged; profiler executes its main and wraps MLX metrics; retained model is comparison only",
    memoryUnits: "bytes; macOS ps RSS and getrusage peak RSS; MLX allocations reported separately and must not be added to RSS",
    scope: "synthetic texts; each baseline bypasses the result cache; no remote calls; OS file cache is not flushed" };
  await writeFile(join(output, "metadata.json"), JSON.stringify(metadata, null, 2) + "\n");
  for (const profiled of [false, true]) for (const example of cases) {
    const measurement = await measure(profiled ? profiler : worker, [{ prompt: translationPrompt(example.text, example.from, example.to) }], profiled);
    const translated = restoreTranslation(measurement.texts[0]!, protectTranslation(example.text).values);
    assert.ok(measurement.firstPartialSeconds && translated.trim() && translated !== example.text);
    if (profiled) assert.equal(translated, results.find(r => r.mode === "installed" && r.name === example.name)!.translated);
    results.push({ mode: profiled ? "profiled-new-process" : "installed", name: example.name, translated, measurement });
    console.log(JSON.stringify({ mode: results.at(-1)!.mode, sample: example.name, seconds: measurement.seconds,
      firstPartialSeconds: measurement.firstPartialSeconds, peakRSSBytes: measurement.sampledPeakRSSBytes }));
    await writeFile(join(output, "results.json"), JSON.stringify({ passed: false, cases, results }, null, 2) + "\n");
  }
  const retainedCases = [cases[0]!, ...cases];
  const retained = await measure(profiler, retainedCases.map(c => ({ prompt: translationPrompt(c.text, c.from, c.to) })), true, true);
  retainedCases.forEach((example, index) => {
    const translated = restoreTranslation(retained.texts[index]!, protectTranslation(example.text).values);
    assert.equal(translated, results.find(r => r.mode === "installed" && r.name === example.name)!.translated);
    const metrics = retained.metrics[index]!;
    assert.equal(metrics.modelReused, index > 0);
    results.push({ mode: index === 0 ? "retained-warmup" : "retained-model", name: example.name, translated,
      measurement: { seconds: Number(metrics.requestSeconds), firstPartialSeconds: Number(metrics.firstPartialSeconds),
        sampledPeakRSSBytes: retained.sampledPeakRSSBytes, texts: [retained.texts[index]!], metrics: [metrics] } });
    console.log(JSON.stringify({ mode: results.at(-1)!.mode, sample: example.name, metrics }));
  });
  assert.equal(sha(await readFile(worker)), metadata.workerSHA256);
  const after = installedWorkers(); assert.equal(after.length, 0, "Installed workers remained after the measurement");
  await writeFile(join(output, "results.json"), JSON.stringify({ passed: true, cases, results, installedWorkersAfter: after,
    comparisonsMatched: cases.length + retainedCases.length, remoteCalls: 0, retainedProcessExited: true, retainedProcessSeconds: retained.seconds }, null, 2) + "\n");
} catch (error) {
  await writeFile(join(output, "failure.json"), JSON.stringify({ passed: false, error: String(error), results }, null, 2) + "\n");
  throw error;
}
