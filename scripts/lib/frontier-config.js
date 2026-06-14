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
    memoryPath: path.join(rootDir, "文档与记忆", "ai_information_collect.md"),
  };
}

module.exports = { createPaths };
