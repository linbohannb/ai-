const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

test("createEventCardMarkdown renders required frontier metadata fields", () => {
  const { createEventCardMarkdown } = require("../scripts/lib/event-card");

  const markdown = createEventCardMarkdown({
    date: "2026-06-11",
    captured_at: "2026-06-12T10:56:26.659Z",
    company: "OpenAI",
    title: "OpenAI ships a coding agent update",
    themes: ["AI agent", "AI coding"],
    source_type: "rss",
    source_name: "OpenAI Blog",
    source_url: "https://example.com/openai",
    summary: "The update pushes coding workflows toward agents.",
  });

  assert.match(markdown, /日期: 2026-06-11/);
  assert.match(markdown, /抓取时间: 2026-06-12T10:56:26.659Z/);
  assert.match(markdown, /公司: OpenAI/);
  assert.match(markdown, /实体: \[OpenAI\]/);
  assert.match(markdown, /分类: 模型/);
  assert.match(markdown, /主题: \[AI 智能体, AI 编程\]/);
  assert.match(markdown, /来源类型: RSS/);
  assert.match(markdown, /来源名称: OpenAI Blog/);
  assert.match(markdown, /来源链接: https:\/\/example\.com\/openai/);
  assert.match(markdown, /重要性: 中/);
  assert.match(markdown, /置信度: 中/);
  assert.match(markdown, /周报候选: 是/);
  assert.match(markdown, /预测候选: 否/);
  assert.match(markdown, /## 一句话摘要/);
  assert.match(markdown, /## 为什么重要/);
  assert.match(markdown, /## 核心事实/);
  assert.match(markdown, /## 观察信号/);
  assert.match(markdown, /## 相关链接/);
});

test("eventCardPath normalizes RSS-style dates into a stable event card path", () => {
  const { eventCardPath } = require("../scripts/lib/event-card");

  const cardPath = eventCardPath("D:\\events", {
    company: "Meta",
    title: "SilverTorch powers retrieval efficiency",
    published_at: "Thu, 11 Jun 2026 00:00:00 GMT",
  });

  assert.equal(
    cardPath,
    path.join("D:\\events", "2026", "2026-06", "2026-06-11-meta-silvertorch-powers-retrieval-efficiency.md")
  );
});

test("buildFrontierEvents writes cards for collected and manual raw items", () => {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "frontier-events-"));

  try {
    const rawMonthDir = path.join(tempRoot, "data", "raw", "2026", "2026-06");
    fs.mkdirSync(rawMonthDir, { recursive: true });

    fs.writeFileSync(
      path.join(rawMonthDir, "2026-06-12-sources.json"),
      `${JSON.stringify(
        {
          run_date: "2026-06-12T10:56:26.659Z",
          items: [
            {
              source_id: "meta-engineering",
              source_type: "rss",
              company: "Meta",
              themes: ["AI agent", "compute"],
              title: "Lights Out, Systems On",
              url: "https://example.com/meta-compute",
              published_at: "Thu, 11 Jun 2026 00:00:00 GMT",
              summary: "Meta validates instant power loss readiness in data centers.",
              captured_at: "2026-06-12T10:56:26.659Z",
            },
          ],
        },
        null,
        2
      )}\n`,
      "utf8"
    );

    fs.writeFileSync(
      path.join(rawMonthDir, "2026-06-12-manual.json"),
      `${JSON.stringify(
        {
          run_date: "2026-06-12T13:16:02.858Z",
          items: [
            {
              source_id: "manual-inbox",
              source_type: "manual",
              company: "Anthropic",
              themes: ["AI coding"],
              title: "Anthropic notebook note",
              url: "https://example.com/anthropic-note",
              published_at: "2026-06-10T12:00:00.000Z",
              summary: "A manual note captured for weekly review.",
              captured_at: "2026-06-12T13:16:02.858Z",
              manual: true,
            },
          ],
        },
        null,
        2
      )}\n`,
      "utf8"
    );

    const { buildFrontierEvents } = require("../scripts/build-frontier-events");
    const result = buildFrontierEvents({ rootDir: tempRoot });

    assert.equal(result.created.length, 2);

    const sourceCardPath = path.join(
      tempRoot,
      "data",
      "events",
      "2026",
      "2026-06",
      "2026-06-11-meta-lights-out-systems-on.md"
    );
    const manualCardPath = path.join(
      tempRoot,
      "data",
      "events",
      "2026",
      "2026-06",
      "2026-06-10-anthropic-anthropic-notebook-note.md"
    );

    assert.deepEqual(result.created.sort(), [manualCardPath, sourceCardPath].sort());
    assert.equal(fs.existsSync(sourceCardPath), true);
    assert.equal(fs.existsSync(manualCardPath), true);

    const sourceCard = fs.readFileSync(sourceCardPath, "utf8");
    const manualCard = fs.readFileSync(manualCardPath, "utf8");

    assert.match(sourceCard, /日期: 2026-06-11/);
    assert.match(sourceCard, /分类: 算力/);
    assert.match(sourceCard, /来源名称: Meta/);
    assert.match(sourceCard, /来源链接: https:\/\/example\.com\/meta-compute/);
    assert.match(manualCard, /日期: 2026-06-10/);
    assert.match(manualCard, /来源类型: 手动/);
    assert.match(manualCard, /分类: 模型/);
    assert.match(manualCard, /A manual note captured for weekly review\./);
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
});
