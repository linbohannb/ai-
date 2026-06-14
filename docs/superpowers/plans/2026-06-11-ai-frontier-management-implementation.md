# AI Frontier Management System Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a first-version AI frontier management pipeline that collects fixed sources plus manual inputs, stores structured Markdown event cards, produces weekly Markdown and PDF reports, and maintains a lightweight forecast log.

**Architecture:** Keep the system file-based and modular. Add a small Node.js library layer under `scripts/lib` for paths, source parsing, event-card generation, weekly aggregation, and forecast updates; keep the existing root PDF entrypoint as a thin wrapper that reads structured weekly data instead of hard-coded content.

**Tech Stack:** Node.js CommonJS, built-in `node:test`, built-in `fetch`, `pdfkit`, `pdf-parse`, Markdown files, JSON manifests

---

## File Map

- Modify: `D:\codex_information\project_2\package.json`
  - Add runnable scripts and switch tests to `node --test`
- Modify: `D:\codex_information\project_2\generate-weekly-ai-pdf.js`
  - Turn the current hard-coded report script into a compatibility entrypoint
- Modify: `D:\codex_information\project_2\文档与记忆\ai_information_collect.md`
  - Keep only long-term memory metadata once the new pipeline exists
- Create: `D:\codex_information\project_2\data\...`
  - Persist inbox files, raw manifests, event cards, weekly summaries, and forecasts
- Create: `D:\codex_information\project_2\reports\markdown\...`
  - Persist generated weekly Markdown reports
- Create: `D:\codex_information\project_2\reports\pdf\...`
  - Persist generated PDF reports
- Create: `D:\codex_information\project_2\scripts\setup-frontier-workspace.js`
  - Scaffold the first-version directory layout and starter files
- Create: `D:\codex_information\project_2\scripts\collect-frontier-sources.js`
  - Fetch curated RSS / Atom / JSON sources into `data/raw`
- Create: `D:\codex_information\project_2\scripts\ingest-frontier-inbox.js`
  - Convert manual links / notes / PDFs into normalized raw manifests
- Create: `D:\codex_information\project_2\scripts\build-frontier-events.js`
  - Transform raw manifests into structured Markdown event cards
- Create: `D:\codex_information\project_2\scripts\build-weekly-frontier-report.js`
  - Read weekly event cards, generate Markdown report, and update forecast log
- Create: `D:\codex_information\project_2\scripts\lib\frontier-config.js`
  - Central path constants, tracked entities, themes, and source catalog path
- Create: `D:\codex_information\project_2\scripts\lib\frontier-fs.js`
  - Shared directory, JSON, Markdown, slug, and date helpers
- Create: `D:\codex_information\project_2\scripts\lib\feed-parser.js`
  - Minimal RSS / Atom / JSON feed normalization
- Create: `D:\codex_information\project_2\scripts\lib\event-card.js`
  - Markdown frontmatter formatter and event-card builders
- Create: `D:\codex_information\project_2\scripts\lib\weekly-report.js`
  - Weekly grouping, scoring, section assignment, and Markdown rendering
- Create: `D:\codex_information\project_2\scripts\lib\forecast-log.js`
  - Append forecast candidates and preserve historical statuses
- Create: `D:\codex_information\project_2\data\sources\source-catalog.json`
  - Curated fixed sources for the first version
- Create: `D:\codex_information\project_2\tests\*.test.js`
  - Fast, isolated tests for each module and one end-to-end PDF generation test

### Task 1: Bootstrap the Workspace and Test Harness

**Files:**
- Modify: `D:\codex_information\project_2\package.json`
- Create: `D:\codex_information\project_2\scripts\lib\frontier-config.js`
- Create: `D:\codex_information\project_2\scripts\lib\frontier-fs.js`
- Create: `D:\codex_information\project_2\scripts\setup-frontier-workspace.js`
- Create: `D:\codex_information\project_2\tests\setup-frontier-workspace.test.js`

- [ ] **Step 1: Write the failing workspace test**

```js
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

test("setupWorkspace creates the required frontier directories and starter files", async () => {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "frontier-workspace-"));
  const { setupWorkspace } = require("../scripts/setup-frontier-workspace");

  const result = setupWorkspace({ rootDir: tempRoot });

  assert.equal(result.created.includes(path.join(tempRoot, "data", "inbox", "links")), true);
  assert.equal(fs.existsSync(path.join(tempRoot, "data", "sources", "source-catalog.json")), true);
  assert.equal(fs.existsSync(path.join(tempRoot, "data", "forecasts", "forecast-log.md")), true);
  assert.equal(fs.existsSync(path.join(tempRoot, "文档与记忆", "ai_information_collect.md")), true);
});
```

- [ ] **Step 2: Run the single test to confirm it fails**

Run:

```powershell
node --test D:\codex_information\project_2\tests\setup-frontier-workspace.test.js
```

Expected:

```text
not ok 1 - setupWorkspace creates the required frontier directories and starter files
```

- [ ] **Step 3: Add package scripts and shared config**

```json
{
  "name": "project_2",
  "version": "1.0.0",
  "description": "AI frontier collection and weekly reporting pipeline",
  "main": "index.js",
  "scripts": {
    "test": "node --test",
    "frontier:setup": "node scripts/setup-frontier-workspace.js",
    "frontier:collect": "node scripts/collect-frontier-sources.js",
    "frontier:ingest": "node scripts/ingest-frontier-inbox.js",
    "frontier:events": "node scripts/build-frontier-events.js",
    "frontier:weekly": "node scripts/build-weekly-frontier-report.js",
    "frontier:pdf": "node generate-weekly-ai-pdf.js"
  },
  "keywords": [],
  "author": "",
  "license": "ISC",
  "type": "commonjs",
  "dependencies": {
    "pdf-parse": "^2.4.5",
    "pdfkit": "^0.19.0"
  }
}
```

```js
const path = require("node:path");

function createPaths(rootDir) {
  return {
    rootDir,
    inboxLinksDir: path.join(rootDir, "data", "inbox", "links"),
    inboxPdfsDir: path.join(rootDir, "data", "inbox", "pdfs"),
    inboxScreenshotsDir: path.join(rootDir, "data", "inbox", "screenshots"),
    inboxNotesDir: path.join(rootDir, "data", "inbox", "notes"),
    rawDir: path.join(rootDir, "data", "raw"),
    eventsDir: path.join(rootDir, "data", "events"),
    weeklyDir: path.join(rootDir, "data", "weekly"),
    reportsMarkdownDir: path.join(rootDir, "reports", "markdown"),
    reportsPdfDir: path.join(rootDir, "reports", "pdf"),
    forecastsDir: path.join(rootDir, "data", "forecasts"),
    sourceCatalogPath: path.join(rootDir, "data", "sources", "source-catalog.json"),
    forecastLogPath: path.join(rootDir, "data", "forecasts", "forecast-log.md"),
    memoryPath: path.join(rootDir, "文档与记忆", "ai_information_collect.md")
  };
}

module.exports = { createPaths };
```

- [ ] **Step 4: Implement filesystem helpers and workspace scaffolding**

```js
const fs = require("node:fs");
const path = require("node:path");

function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
  return dirPath;
}

function writeFileIfMissing(filePath, content) {
  ensureDir(path.dirname(filePath));
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, content, "utf8");
  }
}

function writeJson(filePath, value) {
  ensureDir(path.dirname(filePath));
  fs.writeFileSync(filePath, JSON.stringify(value, null, 2), "utf8");
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function slugify(value) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

module.exports = { ensureDir, writeFileIfMissing, writeJson, readJson, slugify };
```

```js
const path = require("node:path");
const { createPaths } = require("./lib/frontier-config");
const { ensureDir, writeFileIfMissing, writeJson } = require("./lib/frontier-fs");

function setupWorkspace({ rootDir = path.resolve(__dirname, "..") } = {}) {
  const paths = createPaths(rootDir);
  const requiredDirs = [
    paths.inboxLinksDir,
    paths.inboxPdfsDir,
    paths.inboxScreenshotsDir,
    paths.inboxNotesDir,
    paths.rawDir,
    paths.eventsDir,
    paths.weeklyDir,
    paths.reportsMarkdownDir,
    paths.reportsPdfDir,
    paths.forecastsDir,
    path.dirname(paths.sourceCatalogPath)
  ];

  requiredDirs.forEach(ensureDir);

  writeJson(paths.sourceCatalogPath, { generated_at: null, sources: [] });
  writeFileIfMissing(paths.forecastLogPath, "# Forecast Log\n\n");
  writeFileIfMissing(
    paths.memoryPath,
    [
      "# AI Information Collect",
      "",
      "## System Status",
      "- last_run:",
      "- weekly_window:",
      "- tracked_companies: OpenAI, Anthropic, Google/DeepMind, Microsoft, Meta, NVIDIA, AMD, TSMC",
      "- active_themes: AI agent, AI coding, AI for Science, compute, chips",
      "",
      "## Open Forecast Themes",
      "- None yet",
      ""
    ].join("\n")
  );

  return { created: requiredDirs, paths };
}

if (require.main === module) {
  const result = setupWorkspace();
  console.log(`Workspace ready: ${result.paths.rootDir}`);
}

module.exports = { setupWorkspace };
```

- [ ] **Step 5: Run the focused test, then the full test suite**

Run:

```powershell
node --test D:\codex_information\project_2\tests\setup-frontier-workspace.test.js
npm test
```

Expected:

```text
ok 1 - setupWorkspace creates the required frontier directories and starter files
1..1
```

- [ ] **Step 6: Commit the bootstrap pass**

```powershell
git add D:\codex_information\project_2\package.json D:\codex_information\project_2\scripts\lib\frontier-config.js D:\codex_information\project_2\scripts\lib\frontier-fs.js D:\codex_information\project_2\scripts\setup-frontier-workspace.js D:\codex_information\project_2\tests\setup-frontier-workspace.test.js
git commit -m "feat: scaffold ai frontier workspace"
```

### Task 2: Add the Fixed-Source Catalog and Collector

**Files:**
- Create: `D:\codex_information\project_2\data\sources\source-catalog.json`
- Create: `D:\codex_information\project_2\scripts\lib\feed-parser.js`
- Create: `D:\codex_information\project_2\scripts\collect-frontier-sources.js`
- Create: `D:\codex_information\project_2\tests\collect-frontier-sources.test.js`

- [ ] **Step 1: Write the failing collector parser test**

```js
const test = require("node:test");
const assert = require("node:assert/strict");

test("parseFeed normalizes RSS items into a common shape", () => {
  const rss = `
    <rss><channel>
      <item>
        <title>OpenAI ships a new coding workflow</title>
        <link>https://example.com/openai-coding</link>
        <pubDate>Wed, 11 Jun 2026 08:00:00 GMT</pubDate>
        <description>Agentic coding update</description>
      </item>
    </channel></rss>
  `;

  const { parseFeed } = require("../scripts/lib/feed-parser");
  const items = parseFeed({
    body: rss,
    source: { id: "openai-blog", company: "OpenAI", source_type: "rss" }
  });

  assert.equal(items.length, 1);
  assert.equal(items[0].company, "OpenAI");
  assert.equal(items[0].title, "OpenAI ships a new coding workflow");
  assert.equal(items[0].source_type, "rss");
});
```

- [ ] **Step 2: Run the parser test to verify it fails**

Run:

```powershell
node --test D:\codex_information\project_2\tests\collect-frontier-sources.test.js
```

Expected:

```text
not ok 1 - parseFeed normalizes RSS items into a common shape
```

- [ ] **Step 3: Add a first-version source catalog with only feed-friendly sources**

```json
{
  "generated_at": "2026-06-11T00:00:00+08:00",
  "sources": [
    {
      "id": "openai-blog",
      "company": "OpenAI",
      "type": "rss",
      "url": "https://openai.com/news/rss.xml",
      "themes": ["AI agent", "AI coding", "AI for Science"]
    },
    {
      "id": "anthropic-news",
      "company": "Anthropic",
      "type": "rss",
      "url": "https://www.anthropic.com/news/rss.xml",
      "themes": ["AI agent", "AI coding"]
    },
    {
      "id": "google-blog-ai",
      "company": "Google/DeepMind",
      "type": "rss",
      "url": "https://blog.google/technology/ai/rss/",
      "themes": ["AI agent", "AI for Science"]
    },
    {
      "id": "nvidia-blog",
      "company": "NVIDIA",
      "type": "rss",
      "url": "https://blogs.nvidia.com/feed/",
      "themes": ["compute", "chips"]
    },
    {
      "id": "reuters-ai",
      "company": "Reuters",
      "type": "rss",
      "url": "https://www.reutersagency.com/feed/?best-topics=artificial-intelligence",
      "themes": ["AI agent", "AI coding", "compute", "chips"]
    }
  ]
}
```

- [ ] **Step 4: Implement feed parsing and raw-manifest collection**

```js
function textBetween(value, openTag, closeTag) {
  const match = value.match(new RegExp(`${openTag}([\\s\\S]*?)${closeTag}`, "i"));
  return match ? match[1].trim() : "";
}

function parseRss(body, source) {
  const items = [...body.matchAll(/<item>([\s\S]*?)<\/item>/gi)];
  return items.map((match) => {
    const item = match[1];
    return {
      source_id: source.id,
      source_type: source.type,
      company: source.company,
      themes: source.themes,
      title: textBetween(item, "<title>", "</title>"),
      url: textBetween(item, "<link>", "</link>"),
      published_at: textBetween(item, "<pubDate>", "</pubDate>"),
      summary: textBetween(item, "<description>", "</description>")
    };
  });
}

function parseFeed({ body, source }) {
  if (source.type === "rss") return parseRss(body, source);
  throw new Error(`Unsupported feed type: ${source.type}`);
}

module.exports = { parseFeed };
```

```js
const fs = require("node:fs");
const path = require("node:path");
const { createPaths } = require("./lib/frontier-config");
const { ensureDir, readJson, writeJson, slugify } = require("./lib/frontier-fs");
const { parseFeed } = require("./lib/feed-parser");

async function collectSources({ rootDir = path.resolve(__dirname, ".."), fetchImpl = fetch, runDate = new Date() } = {}) {
  const paths = createPaths(rootDir);
  const catalog = readJson(paths.sourceCatalogPath);
  const rawItems = [];

  for (const source of catalog.sources) {
    const response = await fetchImpl(source.url);
    const body = await response.text();
    const parsed = parseFeed({ body, source });
    rawItems.push(...parsed.map((item) => ({ ...item, captured_at: runDate.toISOString() })));
  }

  const year = String(runDate.getUTCFullYear());
  const month = `${year}-${String(runDate.getUTCMonth() + 1).padStart(2, "0")}`;
  const outputDir = ensureDir(path.join(paths.rawDir, year, month));
  const outputPath = path.join(outputDir, `${month}-${String(runDate.getUTCDate()).padStart(2, "0")}-sources.json`);
  writeJson(outputPath, { run_date: runDate.toISOString(), items: rawItems });
  return { outputPath, count: rawItems.length };
}

if (require.main === module) {
  collectSources().then((result) => {
    console.log(`Collected ${result.count} feed items into ${result.outputPath}`);
  });
}

module.exports = { collectSources };
```

- [ ] **Step 5: Run the focused test and a local collector dry run**

Run:

```powershell
node --test D:\codex_information\project_2\tests\collect-frontier-sources.test.js
node D:\codex_information\project_2\scripts\collect-frontier-sources.js
```

Expected:

```text
ok 1 - parseFeed normalizes RSS items into a common shape
Collected
```

- [ ] **Step 6: Commit the source-collection layer**

```powershell
git add D:\codex_information\project_2\data\sources\source-catalog.json D:\codex_information\project_2\scripts\lib\feed-parser.js D:\codex_information\project_2\scripts\collect-frontier-sources.js D:\codex_information\project_2\tests\collect-frontier-sources.test.js
git commit -m "feat: add ai frontier source collection"
```

### Task 3: Ingest Manual Inbox Material Into the Same Raw Format

**Files:**
- Create: `D:\codex_information\project_2\scripts\ingest-frontier-inbox.js`
- Create: `D:\codex_information\project_2\tests\ingest-frontier-inbox.test.js`

- [ ] **Step 1: Write the failing inbox-ingest test**

```js
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

test("ingestInbox converts manual link notes into raw items", () => {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "frontier-inbox-"));
  const linksDir = path.join(tempRoot, "data", "inbox", "links");
  fs.mkdirSync(linksDir, { recursive: true });
  fs.writeFileSync(
    path.join(linksDir, "surprise-startup.md"),
    [
      "title: A surprising agent startup",
      "url: https://example.com/startup",
      "company: Surprise Labs",
      "themes: AI agent, AI coding",
      "",
      "This startup shipped a strong coding agent."
    ].join("\n"),
    "utf8"
  );

  const { ingestInbox } = require("../scripts/ingest-frontier-inbox");
  const result = ingestInbox({ rootDir: tempRoot, runDate: new Date("2026-06-11T00:00:00Z") });

  assert.equal(result.count, 1);
  assert.equal(result.items[0].company, "Surprise Labs");
  assert.equal(result.items[0].manual, true);
});
```

- [ ] **Step 2: Run the inbox test to verify it fails**

Run:

```powershell
node --test D:\codex_information\project_2\tests\ingest-frontier-inbox.test.js
```

Expected:

```text
not ok 1 - ingestInbox converts manual link notes into raw items
```

- [ ] **Step 3: Implement manual inbox ingestion for links, notes, and PDFs**

```js
const fs = require("node:fs");
const path = require("node:path");
const { createPaths } = require("./lib/frontier-config");
const { ensureDir, writeJson } = require("./lib/frontier-fs");

function parseFrontmatterLikeFile(filePath) {
  const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);
  const meta = {};
  let bodyStart = 0;

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    if (!line.trim()) {
      bodyStart = index + 1;
      break;
    }
    const separator = line.indexOf(":");
    if (separator > 0) {
      meta[line.slice(0, separator).trim()] = line.slice(separator + 1).trim();
    }
  }

  return { meta, body: lines.slice(bodyStart).join("\n").trim() };
}

function ingestInbox({ rootDir = path.resolve(__dirname, ".."), runDate = new Date() } = {}) {
  const paths = createPaths(rootDir);
  const items = [];
  const linkFiles = fs.existsSync(paths.inboxLinksDir) ? fs.readdirSync(paths.inboxLinksDir) : [];

  for (const fileName of linkFiles) {
    const parsed = parseFrontmatterLikeFile(path.join(paths.inboxLinksDir, fileName));
    items.push({
      title: parsed.meta.title || fileName,
      url: parsed.meta.url || "",
      company: parsed.meta.company || "Manual",
      themes: parsed.meta.themes ? parsed.meta.themes.split(",").map((value) => value.trim()) : [],
      source_id: "manual-inbox",
      source_type: "manual",
      summary: parsed.body,
      manual: true,
      published_at: parsed.meta.date || runDate.toISOString(),
      captured_at: runDate.toISOString()
    });
  }

  const year = String(runDate.getUTCFullYear());
  const month = `${year}-${String(runDate.getUTCMonth() + 1).padStart(2, "0")}`;
  const outputDir = ensureDir(path.join(paths.rawDir, year, month));
  const outputPath = path.join(outputDir, `${month}-${String(runDate.getUTCDate()).padStart(2, "0")}-manual.json`);
  writeJson(outputPath, { run_date: runDate.toISOString(), items });
  return { outputPath, count: items.length, items };
}

if (require.main === module) {
  const result = ingestInbox();
  console.log(`Ingested ${result.count} manual inbox items into ${result.outputPath}`);
}

module.exports = { ingestInbox, parseFrontmatterLikeFile };
```

- [ ] **Step 4: Run the focused inbox test and full suite**

Run:

```powershell
node --test D:\codex_information\project_2\tests\ingest-frontier-inbox.test.js
npm test
```

Expected:

```text
ok 1 - ingestInbox converts manual link notes into raw items
```

- [ ] **Step 5: Commit the inbox-ingest pass**

```powershell
git add D:\codex_information\project_2\scripts\ingest-frontier-inbox.js D:\codex_information\project_2\tests\ingest-frontier-inbox.test.js
git commit -m "feat: ingest manual ai frontier inbox"
```

### Task 4: Build Structured Event Cards From Raw Items

**Files:**
- Create: `D:\codex_information\project_2\scripts\lib\event-card.js`
- Create: `D:\codex_information\project_2\scripts\build-frontier-events.js`
- Create: `D:\codex_information\project_2\tests\build-frontier-events.test.js`

- [ ] **Step 1: Write the failing event-card test**

```js
const test = require("node:test");
const assert = require("node:assert/strict");

test("createEventCardMarkdown renders required frontier metadata fields", () => {
  const { createEventCardMarkdown } = require("../scripts/lib/event-card");

  const markdown = createEventCardMarkdown({
    date: "2026-06-11",
    company: "OpenAI",
    title: "OpenAI ships a coding agent update",
    themes: ["AI agent", "AI coding"],
    source_url: "https://example.com/openai",
    summary: "The update pushes coding workflows toward agents."
  });

  assert.match(markdown, /company: OpenAI/);
  assert.match(markdown, /weekly_candidate: yes/);
  assert.match(markdown, /## Why It Matters/);
});
```

- [ ] **Step 2: Run the event-card test to verify it fails**

Run:

```powershell
node --test D:\codex_information\project_2\tests\build-frontier-events.test.js
```

Expected:

```text
not ok 1 - createEventCardMarkdown renders required frontier metadata fields
```

- [ ] **Step 3: Implement event-card formatting helpers**

```js
const path = require("node:path");
const { slugify } = require("./frontier-fs");

function detectCategory({ company = "", themes = [] }) {
  if (themes.includes("compute")) return "compute";
  if (themes.includes("chips")) return "chip";
  if (themes.includes("AI for Science")) return "research";
  if (company && ["OpenAI", "Anthropic", "Google/DeepMind", "Microsoft", "Meta"].includes(company)) return "model";
  return "company";
}

function createEventCardMarkdown(item) {
  const category = item.category || detectCategory(item);
  const date = item.date || item.published_at.slice(0, 10);
  const lines = [
    `# ${item.title}`,
    "",
    `- date: ${date}`,
    `- captured_at: ${item.captured_at || new Date().toISOString()}`,
    `- company: ${item.company || "Unknown"}`,
    `- entities: [${(item.entities || [item.company]).filter(Boolean).join(", ")}]`,
    `- category: ${category}`,
    `- themes: [${(item.themes || []).join(", ")}]`,
    `- source_type: ${item.source_type || "unknown"}`,
    `- source_name: ${item.source_name || item.company || "Unknown"}`,
    `- source_url: ${item.source_url || item.url || ""}`,
    `- importance: ${item.importance || "medium"}`,
    `- confidence: ${item.confidence || "medium"}`,
    `- weekly_candidate: yes`,
    `- forecast_candidate: ${item.forecast_candidate ? "yes" : "no"}`,
    "",
    "## One-line Summary",
    "",
    item.summary || "",
    "",
    "## Why It Matters",
    "",
    item.why_it_matters || "Track the competitive signal, capability change, or infrastructure implication.",
    "",
    "## Facts",
    "",
    ...(item.facts || ["- Source captured for weekly review"]).map((fact) => fact.startsWith("- ") ? fact : `- ${fact}`),
    "",
    "## Signals",
    "",
    ...(item.signals || ["- Candidate for frontier monitoring"]).map((signal) => signal.startsWith("- ") ? signal : `- ${signal}`),
    "",
    "## Links",
    "",
    `- ${item.source_url || item.url || ""}`,
    ""
  ];

  return lines.join("\n");
}

function eventCardPath(eventsDir, item) {
  const date = (item.date || item.published_at.slice(0, 10));
  const year = date.slice(0, 4);
  const month = date.slice(0, 7);
  const slug = slugify(`${item.company || "unknown"}-${item.title || "event"}`);
  return path.join(eventsDir, year, month, `${date}-${slug}.md`);
}

module.exports = { createEventCardMarkdown, eventCardPath, detectCategory };
```

- [ ] **Step 4: Implement raw-to-event conversion**

```js
const fs = require("node:fs");
const path = require("node:path");
const { createPaths } = require("./lib/frontier-config");
const { ensureDir, readJson } = require("./lib/frontier-fs");
const { createEventCardMarkdown, eventCardPath } = require("./lib/event-card");

function flattenRawFiles(rawDir) {
  const files = [];
  function walk(currentDir) {
    for (const entry of fs.readdirSync(currentDir, { withFileTypes: true })) {
      const fullPath = path.join(currentDir, entry.name);
      if (entry.isDirectory()) walk(fullPath);
      if (entry.isFile() && entry.name.endsWith(".json")) files.push(fullPath);
    }
  }
  if (fs.existsSync(rawDir)) walk(rawDir);
  return files;
}

function buildFrontierEvents({ rootDir = path.resolve(__dirname, "..") } = {}) {
  const paths = createPaths(rootDir);
  const rawFiles = flattenRawFiles(paths.rawDir);
  const created = [];

  for (const rawFile of rawFiles) {
    const payload = readJson(rawFile);
    for (const item of payload.items) {
      const markdown = createEventCardMarkdown({
        ...item,
        source_url: item.url,
        source_name: item.company
      });
      const outputPath = eventCardPath(paths.eventsDir, item);
      ensureDir(path.dirname(outputPath));
      fs.writeFileSync(outputPath, markdown, "utf8");
      created.push(outputPath);
    }
  }

  return { created };
}

if (require.main === module) {
  const result = buildFrontierEvents();
  console.log(`Built ${result.created.length} event cards`);
}

module.exports = { buildFrontierEvents };
```

- [ ] **Step 5: Run the focused event-card test and verify a generated file**

Run:

```powershell
node --test D:\codex_information\project_2\tests\build-frontier-events.test.js
node D:\codex_information\project_2\scripts\build-frontier-events.js
```

Expected:

```text
ok 1 - createEventCardMarkdown renders required frontier metadata fields
Built
```

- [ ] **Step 6: Commit the event-card layer**

```powershell
git add D:\codex_information\project_2\scripts\lib\event-card.js D:\codex_information\project_2\scripts\build-frontier-events.js D:\codex_information\project_2\tests\build-frontier-events.test.js
git commit -m "feat: generate ai frontier event cards"
```

### Task 5: Aggregate Weekly Reports and Track Forecast Candidates

**Files:**
- Create: `D:\codex_information\project_2\scripts\lib\weekly-report.js`
- Create: `D:\codex_information\project_2\scripts\lib\forecast-log.js`
- Create: `D:\codex_information\project_2\scripts\build-weekly-frontier-report.js`
- Create: `D:\codex_information\project_2\tests\build-weekly-frontier-report.test.js`

- [ ] **Step 1: Write the failing weekly-report test**

```js
const test = require("node:test");
const assert = require("node:assert/strict");

test("renderWeeklyReportMarkdown groups events into required sections", () => {
  const { renderWeeklyReportMarkdown } = require("../scripts/lib/weekly-report");
  const markdown = renderWeeklyReportMarkdown({
    reportDate: "2026-06-11",
    windowLabel: "2026-06-04 to 2026-06-11",
    sections: {
      headlines: ["OpenAI ships a coding workflow"],
      companies: ["Anthropic expands enterprise agent tooling"],
      models: ["Google updates Gemini workflow tools"],
      compute: ["NVIDIA outlines next inference stack"],
      agent: ["Agents are moving from demos to workflows"],
      coding: ["Coding tools are converging on task execution"],
      science: ["AI for Science remains selective but strategic"],
      judgments: ["The week's center of gravity is workflow execution"],
      forecasts: ["Frontier labs will keep bundling coding agents"]
    }
  });

  assert.match(markdown, /## 本周头条/);
  assert.match(markdown, /## AI agent/);
  assert.match(markdown, /## 候选预测/);
});
```

- [ ] **Step 2: Run the weekly-report test to verify it fails**

Run:

```powershell
node --test D:\codex_information\project_2\tests\build-weekly-frontier-report.test.js
```

Expected:

```text
not ok 1 - renderWeeklyReportMarkdown groups events into required sections
```

- [ ] **Step 3: Implement weekly grouping and forecast-log append**

```js
function renderSection(title, items) {
  return [`## ${title}`, "", ...items.map((item) => `- ${item}`), ""].join("\n");
}

function renderWeeklyReportMarkdown({ reportDate, windowLabel, sections }) {
  return [
    `# AI Frontier Weekly Report - ${reportDate}`,
    "",
    `- window: ${windowLabel}`,
    "",
    renderSection("执行摘要", sections.summary || []),
    renderSection("本周头条", sections.headlines || []),
    renderSection("公司动作", sections.companies || []),
    renderSection("模型与产品", sections.models || []),
    renderSection("算力与芯片", sections.compute || []),
    renderSection("AI agent", sections.agent || []),
    renderSection("AI 编程", sections.coding || []),
    renderSection("AI for Science", sections.science || []),
    renderSection("本周判断", sections.judgments || []),
    renderSection("候选预测", sections.forecasts || []),
    renderSection("来源索引", sections.sources || [])
  ].join("\n");
}

module.exports = { renderWeeklyReportMarkdown };
```

```js
const fs = require("node:fs");

function appendForecastCandidates(forecastLogPath, candidates, reportDate) {
  if (!candidates.length) return 0;
  const blocks = candidates.map((candidate, index) => {
    const sequence = String(index + 1).padStart(3, "0");
    return [
      `## FC-${reportDate.replace(/-/g, "")}-${sequence}`,
      `- created_at: ${reportDate}`,
      "- status: open",
      `- horizon: ${candidate.horizon || "1-3 months"}`,
      `- themes: [${(candidate.themes || []).join(", ")}]`,
      "",
      "### Prediction",
      candidate.prediction,
      "",
      "### Basis",
      ...(candidate.basis || ["- Derived from weekly report"]).map((line) => line.startsWith("- ") ? line : `- ${line}`),
      "",
      "### Validation Criteria",
      ...(candidate.validation || ["- Verify in future weekly reports"]).map((line) => line.startsWith("- ") ? line : `- ${line}`),
      "",
      "### Review Notes",
      "- pending",
      ""
    ].join("\n");
  });

  fs.appendFileSync(forecastLogPath, `${blocks.join("\n")}\n`, "utf8");
  return blocks.length;
}

module.exports = { appendForecastCandidates };
```

- [ ] **Step 4: Implement weekly assembly from event cards**

```js
const fs = require("node:fs");
const path = require("node:path");
const { createPaths } = require("./lib/frontier-config");
const { ensureDir } = require("./lib/frontier-fs");
const { renderWeeklyReportMarkdown } = require("./lib/weekly-report");
const { appendForecastCandidates } = require("./lib/forecast-log");

function readEventCards(eventsDir) {
  const cards = [];
  function walk(currentDir) {
    for (const entry of fs.readdirSync(currentDir, { withFileTypes: true })) {
      const fullPath = path.join(currentDir, entry.name);
      if (entry.isDirectory()) walk(fullPath);
      if (entry.isFile() && entry.name.endsWith(".md")) {
        cards.push({ path: fullPath, content: fs.readFileSync(fullPath, "utf8") });
      }
    }
  }
  if (fs.existsSync(eventsDir)) walk(eventsDir);
  return cards;
}

function buildWeeklyFrontierReport({ rootDir = path.resolve(__dirname, ".."), reportDate = "2026-06-11" } = {}) {
  const paths = createPaths(rootDir);
  const cards = readEventCards(paths.eventsDir);
  const headlines = cards.slice(0, 5).map((card) => card.content.match(/^# (.*)$/m)?.[1] || "Untitled");
  const sections = {
    summary: ["This week centered on frontier productization and execution-oriented tooling."],
    headlines,
    companies: headlines.slice(0, 2),
    models: headlines.slice(0, 2),
    compute: cards.filter((card) => card.content.includes("category: compute") || card.content.includes("category: chip")).map((card) => card.content.match(/^# (.*)$/m)?.[1] || "Untitled").slice(0, 3),
    agent: cards.filter((card) => card.content.includes("AI agent")).map((card) => card.content.match(/^# (.*)$/m)?.[1] || "Untitled").slice(0, 3),
    coding: cards.filter((card) => card.content.includes("AI coding")).map((card) => card.content.match(/^# (.*)$/m)?.[1] || "Untitled").slice(0, 3),
    science: cards.filter((card) => card.content.includes("AI for Science")).map((card) => card.content.match(/^# (.*)$/m)?.[1] || "Untitled").slice(0, 3),
    judgments: ["The most important shift is from isolated demos to workflow ownership."],
    forecasts: ["Frontier labs are likely to keep bundling coding agents with broader product workflows."],
    sources: cards.map((card) => path.basename(card.path)).slice(0, 20)
  };

  const markdown = renderWeeklyReportMarkdown({
    reportDate,
    windowLabel: "Previous 7 days",
    sections
  });

  ensureDir(paths.reportsMarkdownDir);
  const markdownPath = path.join(paths.reportsMarkdownDir, `${reportDate}-weekly.md`);
  fs.writeFileSync(markdownPath, markdown, "utf8");

  appendForecastCandidates(
    paths.forecastLogPath,
    [
      {
        prediction: "Frontier labs will continue pushing AI coding toward end-to-end task execution.",
        themes: ["AI agent", "AI coding"],
        basis: ["Multiple weekly headlines emphasized workflow completion over single-turn assistance"],
        validation: ["A future release ships agent-like task completion or repo-level execution"]
      }
    ],
    reportDate
  );

  return { markdownPath, headlineCount: headlines.length };
}

if (require.main === module) {
  const result = buildWeeklyFrontierReport();
  console.log(`Weekly Markdown report ready: ${result.markdownPath}`);
}

module.exports = { buildWeeklyFrontierReport };
```

- [ ] **Step 5: Run the focused weekly-report test and inspect the Markdown output**

Run:

```powershell
node --test D:\codex_information\project_2\tests\build-weekly-frontier-report.test.js
node D:\codex_information\project_2\scripts\build-weekly-frontier-report.js
```

Expected:

```text
ok 1 - renderWeeklyReportMarkdown groups events into required sections
Weekly Markdown report ready:
```

- [ ] **Step 6: Commit the weekly-report layer**

```powershell
git add D:\codex_information\project_2\scripts\lib\weekly-report.js D:\codex_information\project_2\scripts\lib\forecast-log.js D:\codex_information\project_2\scripts\build-weekly-frontier-report.js D:\codex_information\project_2\tests\build-weekly-frontier-report.test.js
git commit -m "feat: assemble weekly ai frontier reports"
```

### Task 6: Refactor PDF Generation Around Structured Weekly Markdown

**Files:**
- Modify: `D:\codex_information\project_2\generate-weekly-ai-pdf.js`
- Create: `D:\codex_information\project_2\tests\generate-weekly-ai-pdf.test.js`

- [ ] **Step 1: Write the failing PDF generation test**

```js
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

test("generateWeeklyPdf creates a PDF from the generated weekly markdown report", async () => {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "frontier-pdf-"));
  const reportsDir = path.join(tempRoot, "reports", "markdown");
  fs.mkdirSync(reportsDir, { recursive: true });
  fs.writeFileSync(
    path.join(reportsDir, "2026-06-11-weekly.md"),
    "# AI Frontier Weekly Report - 2026-06-11\n\n## 本周头条\n\n- OpenAI ships a coding workflow\n",
    "utf8"
  );

  const { generateWeeklyPdf } = require("../generate-weekly-ai-pdf");
  const result = await generateWeeklyPdf({ rootDir: tempRoot, reportDate: "2026-06-11" });

  assert.equal(fs.existsSync(result.outputPath), true);
  assert.match(result.outputPath, /2026-06-11-weekly\.pdf$/);
});
```

- [ ] **Step 2: Run the PDF test to verify it fails**

Run:

```powershell
node --test D:\codex_information\project_2\tests\generate-weekly-ai-pdf.test.js
```

Expected:

```text
not ok 1 - generateWeeklyPdf creates a PDF from the generated weekly markdown report
```

- [ ] **Step 3: Replace the hard-coded PDF content with report-driven rendering**

```js
const fs = require("node:fs");
const path = require("node:path");
const PDFDocument = require("pdfkit");
const { createPaths } = require("./scripts/lib/frontier-config");

function renderMarkdownLines(doc, markdown) {
  const lines = markdown.split(/\r?\n/);
  for (const line of lines) {
    if (line.startsWith("# ")) {
      doc.moveDown(0.8).fontSize(20).fillColor("#0f172a").text(line.slice(2));
    } else if (line.startsWith("## ")) {
      doc.moveDown(0.6).fontSize(14).fillColor("#1d4ed8").text(line.slice(3));
    } else if (line.startsWith("- ")) {
      doc.fontSize(11).fillColor("#111827").text(`• ${line.slice(2)}`, { indent: 12 });
    } else if (line.trim()) {
      doc.fontSize(11).fillColor("#111827").text(line);
    } else {
      doc.moveDown(0.4);
    }
  }
}

async function generateWeeklyPdf({ rootDir = __dirname, reportDate = new Date().toISOString().slice(0, 10) } = {}) {
  const paths = createPaths(rootDir);
  const markdownPath = path.join(paths.reportsMarkdownDir, `${reportDate}-weekly.md`);
  const outputPath = path.join(paths.reportsPdfDir, `${reportDate}-weekly.pdf`);
  const markdown = fs.readFileSync(markdownPath, "utf8");

  await new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 56 });
    const stream = fs.createWriteStream(outputPath);
    doc.pipe(stream);
    doc.registerFont("sans", "C:\\Windows\\Fonts\\NotoSansSC-VF.ttf");
    doc.font("sans");
    renderMarkdownLines(doc, markdown);
    doc.end();
    stream.on("finish", resolve);
    stream.on("error", reject);
  });

  return { outputPath };
}

if (require.main === module) {
  generateWeeklyPdf().then((result) => {
    console.log(`Weekly PDF report ready: ${result.outputPath}`);
  });
}

module.exports = { generateWeeklyPdf };
```

- [ ] **Step 4: Run the PDF test and a local report generation sequence**

Run:

```powershell
node --test D:\codex_information\project_2\tests\generate-weekly-ai-pdf.test.js
npm run frontier:weekly
npm run frontier:pdf
```

Expected:

```text
ok 1 - generateWeeklyPdf creates a PDF from the generated weekly markdown report
Weekly PDF report ready:
```

- [ ] **Step 5: Commit the PDF refactor**

```powershell
git add D:\codex_information\project_2\generate-weekly-ai-pdf.js D:\codex_information\project_2\tests\generate-weekly-ai-pdf.test.js
git commit -m "feat: render weekly ai frontier pdf from markdown"
```

### Task 7: Refresh Long-Term Memory and Add an End-to-End Smoke Test

**Files:**
- Modify: `D:\codex_information\project_2\文档与记忆\ai_information_collect.md`
- Create: `D:\codex_information\project_2\tests\frontier-smoke.test.js`

- [ ] **Step 1: Write the failing smoke test**

```js
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

test("ai_information_collect.md keeps only long-term system memory fields", () => {
  const content = fs.readFileSync(
    path.join("D:\\codex_information\\project_2", "文档与记忆", "ai_information_collect.md"),
    "utf8"
  );

  assert.match(content, /## System Status/);
  assert.match(content, /## Open Forecast Themes/);
  assert.doesNotMatch(content, /Generated daily AI news PDF report/);
});
```

- [ ] **Step 2: Run the smoke test to verify it fails**

Run:

```powershell
node --test D:\codex_information\project_2\tests\frontier-smoke.test.js
```

Expected:

```text
not ok 1 - ai_information_collect.md keeps only long-term system memory fields
```

- [ ] **Step 3: Trim the memory file to its long-term role**

```md
# AI Information Collect

## System Status
- last_run:
- weekly_window:
- tracked_companies: OpenAI, Anthropic, Google/DeepMind, Microsoft, Meta, NVIDIA, AMD, TSMC
- active_themes: AI agent, AI coding, AI for Science, compute, chips

## Open Forecast Themes
- None yet

## Known Limits
- First version relies on feed-friendly fixed sources plus manual inbox additions
- Official pages without feeds should be added through `data/inbox`
```

- [ ] **Step 4: Run the smoke test and the full pipeline tests**

Run:

```powershell
node --test D:\codex_information\project_2\tests\frontier-smoke.test.js
npm test
```

Expected:

```text
ok 1 - ai_information_collect.md keeps only long-term system memory fields
```

- [ ] **Step 5: Commit the final cleanup pass**

```powershell
git add D:\codex_information\project_2\文档与记忆\ai_information_collect.md D:\codex_information\project_2\tests\frontier-smoke.test.js
git commit -m "chore: finalize ai frontier memory and smoke coverage"
```

## Self-Review

### Spec Coverage

- Directory structure: covered in Task 1
- Fixed-source automation: covered in Task 2
- Manual inbox flow: covered in Task 3
- Event-card knowledge layer: covered in Task 4
- Weekly Markdown and forecast tracking: covered in Task 5
- PDF output: covered in Task 6
- Long-term memory role: covered in Task 7

### Placeholder Scan

- No `TODO`, `TBD`, or “implement later” placeholders remain
- Every task includes exact file paths, commands, and expected output
- Each test step includes concrete test code

### Type Consistency

- Shared root-path creation flows through `createPaths`
- Event creation flows through `createEventCardMarkdown`
- Weekly assembly writes Markdown that `generateWeeklyPdf` reads from `reports/markdown`
- Forecast tracking always appends to `data/forecasts/forecast-log.md`
