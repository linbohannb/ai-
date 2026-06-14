const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

test("renderWeeklyReportMarkdown groups events into required sections", () => {
  const { renderWeeklyReportMarkdown } = require("../scripts/lib/weekly-report");

  const markdown = renderWeeklyReportMarkdown({
    reportDate: "2026-06-11",
    windowLabel: "2026-06-05 至 2026-06-11",
    sections: {
      summary: ["本周重点集中在执行型 AI 产品。"],
      headlines: ["OpenAI ships a coding workflow"],
      companies: ["Anthropic 扩展企业级智能体工具"],
      models: ["Google 更新 Gemini 工作流工具"],
      compute: ["NVIDIA 发布新的推理栈方向"],
      agent: ["智能体正在从演示走向工作流"],
      coding: ["AI 编程工具正在向任务执行收敛"],
      science: ["AI 科学仍然是选择性但重要的方向"],
      judgments: ["本周重心在工作流执行能力"],
      forecasts: ["头部实验室会继续捆绑 AI 编程与智能体能力"],
      sources: ["2026-06-11-openai-coding-workflow.md"],
    },
  });

  assert.match(markdown, /^# AI 前沿周报 - 2026-06-11/m);
  assert.match(markdown, /- 时间窗口: 2026-06-05 至 2026-06-11/);
  assert.match(markdown, /## 执行摘要/);
  assert.match(markdown, /## 本周头条/);
  assert.match(markdown, /## 公司动态/);
  assert.match(markdown, /## 模型进展/);
  assert.match(markdown, /## 算力与芯片/);
  assert.match(markdown, /## AI 智能体/);
  assert.match(markdown, /## AI 编程/);
  assert.match(markdown, /## AI 科学/);
  assert.match(markdown, /## 本周判断/);
  assert.match(markdown, /## 候选预测/);
  assert.match(markdown, /## 来源链接/);
  assert.match(markdown, /- OpenAI ships a coding workflow/);
  assert.doesNotMatch(markdown, /## Empty Section/);
});

test("buildWeeklyFrontierReport filters to the trailing 7-day window and appends forecast candidates", () => {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "frontier-weekly-"));

  try {
    const eventsDir = path.join(tempRoot, "data", "events", "2026", "2026-06");
    const forecastsDir = path.join(tempRoot, "data", "forecasts");
    fs.mkdirSync(eventsDir, { recursive: true });
    fs.mkdirSync(forecastsDir, { recursive: true });
    fs.writeFileSync(path.join(forecastsDir, "forecast-log.md"), "# 预测跟踪\n", "utf8");

    fs.writeFileSync(
      path.join(eventsDir, "2026-06-11-openai-coding-workflow.md"),
      [
        "# OpenAI ships a coding workflow",
        "",
        "- date: 2026-06-11",
        "- captured_at: 2026-06-12T00:00:00.000Z",
        "- company: OpenAI",
        "- entities: [OpenAI]",
        "- category: company",
        "- themes: [AI agent, AI coding]",
        "- source_type: rss",
        "- source_name: OpenAI",
        "- source_url: https://example.com/openai-coding",
        "- importance: high",
        "- confidence: high",
        "- weekly_candidate: yes",
        "- forecast_candidate: yes",
        "",
        "## One-line Summary",
        "",
        "OpenAI pushed coding workflows toward multi-step task execution.",
        "",
        "## Why It Matters",
        "",
        "Execution-oriented coding products are becoming a strategic wedge.",
        "",
        "## Facts",
        "",
        "- The workflow handles repository tasks.",
        "",
        "## Signals",
        "",
        "- Coding agents are taking on more complete tasks.",
        "",
        "## Links",
        "",
        "- https://example.com/openai-coding",
        "",
      ].join("\n"),
      "utf8"
    );

    fs.writeFileSync(
      path.join(eventsDir, "2026-06-09-nvidia-inference-stack.md"),
      [
        "# NVIDIA outlines an inference stack refresh",
        "",
        "- date: 2026-06-09",
        "- captured_at: 2026-06-12T00:00:00.000Z",
        "- company: NVIDIA",
        "- entities: [NVIDIA]",
        "- category: company",
        "- themes: [compute, infrastructure]",
        "- source_type: rss",
        "- source_name: NVIDIA",
        "- source_url: https://example.com/nvidia-stack",
        "- importance: medium",
        "- confidence: medium",
        "- weekly_candidate: yes",
        "- forecast_candidate: no",
        "",
        "## One-line Summary",
        "",
        "NVIDIA described new deployment patterns for inference clusters.",
        "",
        "## Why It Matters",
        "",
        "Compute supply and deployment patterns still shape product velocity.",
        "",
        "## Facts",
        "",
        "- New inference deployment guidance was released.",
        "",
        "## Signals",
        "",
        "- Compute remains a gating factor for frontier products.",
        "",
        "## Links",
        "",
        "- https://example.com/nvidia-stack",
        "",
      ].join("\n"),
      "utf8"
    );

    fs.writeFileSync(
      path.join(eventsDir, "2026-06-01-google-old-history.md"),
      [
        "# Historical card that should not appear",
        "",
        "- date: 2026-06-01",
        "- captured_at: 2026-06-12T00:00:00.000Z",
        "- company: Google",
        "- entities: [Google]",
        "- category: model",
        "- themes: [AI for Science]",
        "- source_type: rss",
        "- source_name: Google",
        "- source_url: https://example.com/old-history",
        "- importance: medium",
        "- confidence: medium",
        "- weekly_candidate: yes",
        "- forecast_candidate: yes",
        "",
        "## One-line Summary",
        "",
        "This older historical card should be filtered out of the weekly report.",
        "",
        "## Why It Matters",
        "",
        "It should not matter because it is outside the weekly window.",
        "",
        "## Facts",
        "",
        "- Historical backfill exists.",
        "",
        "## Signals",
        "",
        "- Weekly scans must ignore it.",
        "",
        "## Links",
        "",
        "- https://example.com/old-history",
        "",
      ].join("\n"),
      "utf8"
    );

    const { buildWeeklyFrontierReport } = require("../scripts/build-weekly-frontier-report");
    const result = buildWeeklyFrontierReport({ rootDir: tempRoot, reportDate: "2026-06-11" });

    const markdown = fs.readFileSync(result.markdownPath, "utf8");
    const forecastLog = fs.readFileSync(path.join(forecastsDir, "forecast-log.md"), "utf8");

    assert.equal(result.markdownPath, path.join(tempRoot, "reports", "markdown", "2026-06-11-weekly.md"));
    assert.equal(result.headlineCount, 2);
    assert.match(markdown, /- 时间窗口: 2026-06-05 至 2026-06-11/);
    assert.match(markdown, /## 本周头条/);
    assert.match(markdown, /OpenAI ships a coding workflow/);
    assert.match(markdown, /NVIDIA outlines an inference stack refresh/);
    assert.match(markdown, /## AI 编程[\s\S]*OpenAI ships a coding workflow/);
    assert.match(markdown, /## AI 智能体[\s\S]*OpenAI ships a coding workflow/);
    assert.match(markdown, /## 算力与芯片[\s\S]*NVIDIA outlines an inference stack refresh/);
    assert.match(markdown, /## 来源链接[\s\S]*https:\/\/example\.com\/openai-coding/);
    assert.doesNotMatch(markdown, /Historical card that should not appear/);
    assert.match(forecastLog, /^# 预测跟踪/m);
    assert.match(forecastLog, /## FC-20260611-001/);
    assert.match(forecastLog, /头部实验室会继续把 AI 编程推进到端到端任务执行。/);
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
});

test("buildWeeklyFrontierReport does not read card files outside the weekly filename window", () => {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "frontier-weekly-window-"));

  try {
    const eventsDir = path.join(tempRoot, "data", "events", "2026", "2026-06");
    const forecastsDir = path.join(tempRoot, "data", "forecasts");
    const inWindowPath = path.join(eventsDir, "2026-06-11-openai-agent.md");
    const historicalPath = path.join(eventsDir, "2026-06-01-historical-backfill.md");
    fs.mkdirSync(eventsDir, { recursive: true });
    fs.mkdirSync(forecastsDir, { recursive: true });
    fs.writeFileSync(path.join(forecastsDir, "forecast-log.md"), "# 预测跟踪\n", "utf8");

    fs.writeFileSync(
      inWindowPath,
      [
        "# OpenAI ships an agent workflow",
        "",
        "- date: 2026-06-11",
        "- captured_at: 2026-06-12T00:00:00.000Z",
        "- company: OpenAI",
        "- entities: [OpenAI]",
        "- category: company",
        "- themes: [AI agent]",
        "- source_type: rss",
        "- source_name: OpenAI",
        "- source_url: https://example.com/openai-agent",
        "- importance: high",
        "- confidence: high",
        "- weekly_candidate: yes",
        "- forecast_candidate: yes",
        "",
        "## One-line Summary",
        "",
        "OpenAI expanded an agent workflow.",
        "",
      ].join("\n"),
      "utf8"
    );

    fs.writeFileSync(
      historicalPath,
      [
        "# Historical backfill should not be read",
        "",
        "- date: 2026-06-01",
        "- source_url: https://example.com/historical",
        "",
      ].join("\n"),
      "utf8"
    );

    const originalReadFileSync = fs.readFileSync;
    fs.readFileSync = function patchedReadFileSync(filePath, ...args) {
      if (String(filePath) === historicalPath) {
        throw new Error("historical card should not be read");
      }

      return originalReadFileSync.call(this, filePath, ...args);
    };

    try {
      const { buildWeeklyFrontierReport } = require("../scripts/build-weekly-frontier-report");
      const result = buildWeeklyFrontierReport({ rootDir: tempRoot, reportDate: "2026-06-11" });
      assert.equal(result.headlineCount, 1);
    } finally {
      fs.readFileSync = originalReadFileSync;
    }
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
});
