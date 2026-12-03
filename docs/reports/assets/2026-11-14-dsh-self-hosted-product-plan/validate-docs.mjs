import assert from "node:assert/strict";
import { readFile, stat, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Window } from "happy-dom";

const directory = dirname(fileURLToPath(import.meta.url));
const repository = resolve(directory, "../../../..");
const output = resolve(directory, "document-validation.json");
const documents = [
  "docs/architecture/DSH_SELF_HOSTED_PRODUCT_PLAN.md",
  "docs/milestones/FT-reuse-features.md",
  "docs/reports/2026-11-14-dsh-self-hosted-product-plan.md",
  "docs/reports/2026-11-14-fredtalk-reuse-plan.md",
];
const dom = new Window();
globalThis.window = dom;
globalThis.document = dom.document;
let links = 0;
let diagrams = 0;
try {
  const mermaid = (await import("mermaid")).default;
  mermaid.initialize({ startOnLoad: false });
  for (const document of documents) {
    const absolute = resolve(repository, document);
    const markdown = await readFile(absolute, "utf8");
    for (const block of markdown.matchAll(/```mermaid\s*\n([\s\S]*?)```/g)) {
      await mermaid.parse(block[1]);
      diagrams += 1;
    }
    const prose = markdown.replace(/```[\s\S]*?```/g, "");
    for (const link of prose.matchAll(/!?\[[^\]]*\]\(([^)\n]+)\)/g)) {
      const target = link[1].replace(/^<|>$/g, "");
      if (/^[a-z][a-z\d+.-]*:/i.test(target) || target.startsWith("#")) continue;
      const path = decodeURIComponent(target.split("#")[0]);
      const destination = resolve(dirname(absolute), path);
      // Reports link to this result before its first successful generation.
      if (destination !== output) {
        assert.ok((await stat(destination)).isFile(), `${document}: ${target}`);
      }
      links += 1;
    }
  }
  const inventory = JSON.parse(await readFile(resolve(directory, "feature-inventory.json"), "utf8"));
  const rows = [...inventory.domains, ...inventory.cross_cutting_constraints];
  const covered = new Set(rows.flatMap(row => row.requirement_ids));
  assert.equal(inventory.domains.length, 15);
  assert.deepEqual([...covered].sort(), inventory.requirement_coverage.covered_ids);
  assert.deepEqual(inventory.requirement_coverage.uncovered_defined_ids, []);
  const requirements = await readFile(resolve(repository, "docs/requirements.md"), "utf8");
  const referencedIDs = new Set([...requirements.matchAll(/\bR\d{2,3}\b/g)].map(match => match[0]));
  assert.deepEqual([...covered].sort(), [...referencedIDs].sort());
  const evidenceFiles = [
    "current-review.json",
    "../2026-11-14-fredtalk-reuse-plan/upstream-source-review.json",
    "../2026-11-14-fredtalk-reuse-plan/verification.json",
  ];
  for (const evidence of evidenceFiles) {
    JSON.parse(await readFile(resolve(directory, evidence), "utf8"));
  }
  const result = {
    status: "passed",
    checkedAt: new Date().toISOString(),
    documents,
    localFileLinks: links,
    mermaidDiagramsParsed: diagrams,
    featureDomains: inventory.domains.length,
    mappedRequirementIDs: covered.size,
    evidenceJSONFiles: evidenceFiles.length + 1,
    scope: "Local link existence, JSON, requirement mapping and Mermaid syntax only; no runtime, visual render or remote link validation.",
  };
  await writeFile(output, JSON.stringify(result, null, 2) + "\n");
  process.stdout.write(JSON.stringify(result, null, 2) + "\n");
} finally {
  await dom.happyDOM.close();
}
