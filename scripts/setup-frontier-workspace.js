const path = require("node:path");
const { createPaths } = require("./lib/frontier-config");
const { ensureDir, writeFileIfMissing } = require("./lib/frontier-fs");

const MEMORY_SCAFFOLD = [
  "# AI 信息收集",
  "",
  "## 系统状态",
  "- last_run:",
  "- weekly_window:",
  "- tracked_companies: OpenAI, Anthropic, Google/DeepMind, Microsoft, Meta, NVIDIA, AMD, TSMC",
  "- active_themes: AI 智能体, AI 编程, AI 科学, 算力, 芯片",
  "",
  "## 开放预测主题",
  "- 暂无",
  "",
  "## 已知限制",
  "- 第一版以固定来源和手动补充为主。",
  "- 无可用 feed 的官方页面需要通过 `data/inbox` 补充。",
  "",
].join("\n");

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
    path.dirname(paths.sourceCatalogPath),
    path.dirname(paths.memoryPath),
  ];

  requiredDirs.forEach(ensureDir);

  writeFileIfMissing(
    paths.sourceCatalogPath,
    JSON.stringify({ generated_at: null, sources: [] }, null, 2)
  );
  writeFileIfMissing(paths.forecastLogPath, "# 预测跟踪\n");
  writeFileIfMissing(paths.memoryPath, MEMORY_SCAFFOLD);

  return { created: requiredDirs, paths };
}

if (require.main === module) {
  const result = setupWorkspace();
  console.log(`工作区已就绪：${result.paths.rootDir}`);
}

module.exports = { setupWorkspace };
