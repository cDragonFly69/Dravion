import { spawn } from "node:child_process";
import { access, readFile } from "node:fs/promises";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { z } from "zod";
import { HostError } from "./runtime";
import { workspaceFingerprint } from "./workspace-identity";
import type { TranslationProvider } from "./translation-provider";

export const LOCAL_TRANSLATION_MODEL = "Qwen3-4B-Instruct-2507-4bit";
export const LOCAL_TRANSLATION_REVISION = "50d427756c6b1b2fe0c0a10f67fbda1fc8e82c1b";
const OUTPUT_LIMIT = 512_000;
const TERMINATE_GRACE_MS = 1_000;
const response = z.discriminatedUnion("event", [
  z.object({ event: z.literal("partial"), text: z.string().max(32_000) }).strict(),
  z.object({ event: z.literal("done"), text: z.string().trim().min(1).max(32_000) }).strict(),
  z.object({ event: z.literal("error"), code: z.enum(["input_too_long", "output_too_long", "incomplete", "engine_failed"]) }).strict(),
]);
const messages = { input_too_long: "这段内容超过本地翻译模型的长度上限，请分段发送。",
  output_too_long: "译文超过长度上限，原文已保留。", incomplete: "本地翻译未完整结束，原文已保留。请重试。",
  engine_failed: "本地翻译模型运行失败，原文已保留。请检查模型安装。" };

/** Only one local inference process at a time; no account, network port or agent. */
export function localTranslation(options: { directory: string; worker: string; python?: string }): TranslationProvider {
  const python = options.python ?? join(options.directory, "runtime/bin/python3");
  let queued = Promise.resolve();
  return { async resolve() {
    try {
      const installation = JSON.parse(await readFile(join(options.directory, "ready.json"), "utf8"));
      if (installation.model !== LOCAL_TRANSLATION_MODEL || installation.revision !== LOCAL_TRANSLATION_REVISION) throw new Error("Model revision mismatch");
      await Promise.all([access(python), access(options.worker), access(join(options.directory, "model/model.safetensors"))]);
    } catch { throw new HostError("本地翻译模型尚未安装完整，请先完成模型安装。", 409); }
    return { model: LOCAL_TRANSLATION_MODEL,
      identity: workspaceFingerprint({ model: LOCAL_TRANSLATION_MODEL, revision: LOCAL_TRANSLATION_REVISION, protocol: 1 }),
      translate(prompt, signal, snapshot) {
        return new Promise<string>((resolve, reject) => {
          const abortWaiting = () => reject(signal.reason);
          signal.addEventListener("abort", abortWaiting, { once: true });
          queued = queued.then(async () => {
            signal.removeEventListener("abort", abortWaiting);
            if (signal.aborted) { reject(signal.reason); return; }
            try { resolve(await runTranslation(python, options.worker, join(options.directory, "model"), prompt, signal, snapshot)); }
            catch (error) { reject(error); }
          });
          if (signal.aborted) abortWaiting();
        });
      } };
  } };
}

function runTranslation(python: string, worker: string, model: string, prompt: string, signal: AbortSignal,
  snapshot: (text: string) => void): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = spawn(python, ["-I", "-B", "-u", worker, "--model", model], { stdio: "pipe", windowsHide: true,
      env: { PATH: "/usr/bin:/bin", LANG: "en_US.UTF-8", HF_HUB_OFFLINE: "1", TRANSFORMERS_OFFLINE: "1", HF_HUB_DISABLE_TELEMETRY: "1" } });
    let failure: Error | undefined, final: string | undefined, bytes = 0, lineBytes = 0;
    let force: NodeJS.Timeout | undefined;
    const fail = (error: Error) => {
      if (failure) return;
      failure = error;
      child.kill("SIGTERM");
      force = setTimeout(() => child.kill("SIGKILL"), TERMINATE_GRACE_MS);
    };
    const abort = () => fail(signal.reason instanceof Error ? signal.reason : new Error("翻译已取消。"));
    signal.addEventListener("abort", abort, { once: true });
    child.stdout.on("data", (data: Buffer) => {
      bytes += data.length;
      if (bytes > OUTPUT_LIMIT * 64) fail(new HostError("本地翻译响应超过上限。", 502));
      for (let offset = 0; offset < data.length;) {
        const newline = data.indexOf(10, offset), end = newline < 0 ? data.length : newline;
        lineBytes += end - offset;
        if (lineBytes > OUTPUT_LIMIT) { fail(new HostError("本地翻译事件超过上限。", 502)); child.stdout.destroy(); return; }
        if (newline < 0) break;
        lineBytes = 0; offset = newline + 1;
      }
    });
    const lines = createInterface({ input: child.stdout, crlfDelay: Infinity });
    lines.on("line", line => {
      if (failure) return;
      try {
        if (line.length > OUTPUT_LIMIT || final !== undefined) throw new Error("Invalid translation stream");
        const message = response.parse(JSON.parse(line));
        if (message.event === "error") fail(new HostError(messages[message.code], 502));
        else if (message.event === "done") final = message.text;
        else snapshot(message.text);
      } catch { fail(new HostError("本地翻译返回了无效的结果。", 502)); }
    });
    // Drain diagnostics without persisting private input or exposing library internals.
    child.stderr.resume();
    child.stdin.on("error", () => fail(new HostError("本地翻译进程连接中断。", 502)));
    child.on("error", () => fail(new HostError("本地翻译进程无法启动，请检查模型安装。", 503)));
    child.on("close", code => {
      clearTimeout(force); signal.removeEventListener("abort", abort); lines.close();
      if (signal.aborted) reject(signal.reason);
      else if (failure) reject(failure);
      else if (code !== 0 || final === undefined) reject(new HostError("本地翻译进程提前退出，未采用部分译文。", 502));
      else resolve(final);
    });
    if (signal.aborted) abort();
    else child.stdin.end(JSON.stringify({ prompt }) + "\n");
  });
}
