const path = require("node:path");
const { setupWorkspace } = require("./setup-frontier-workspace");
const { collectSources } = require("./collect-frontier-sources");
const { ingestInbox } = require("./ingest-frontier-inbox");
const { buildFrontierEvents } = require("./build-frontier-events");
const { buildWeeklyFrontierReport } = require("./build-weekly-frontier-report");
const { generateWeeklyPdf } = require("../generate-weekly-ai-pdf");

function normalizeReportDate(value) {
  if (!value) {
    return new Date().toISOString().slice(0, 10);
  }

  if (value instanceof Date) {
    return value.toISOString().slice(0, 10);
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new Error(`Invalid reportDate: ${value}`);
  }

  return parsed.toISOString().slice(0, 10);
}

async function runFrontierPipeline({
  rootDir = path.resolve(__dirname, ".."),
  runDate = new Date(),
  reportDate = runDate,
  fetchImpl,
} = {}) {
  const normalizedReportDate = normalizeReportDate(reportDate);

  const workspace = setupWorkspace({ rootDir });
  const collect = await collectSources({ rootDir, runDate, fetchImpl, continueOnError: true });
  const ingest = await ingestInbox({ rootDir, runDate });
  const events = buildFrontierEvents({ rootDir });
  const weekly = buildWeeklyFrontierReport({ rootDir, reportDate: normalizedReportDate });
  const pdf = await generateWeeklyPdf({ rootDir, reportDate: normalizedReportDate });

  return {
    rootDir,
    reportDate: normalizedReportDate,
    workspace,
    collect,
    ingest,
    events,
    weekly,
    pdf,
  };
}

if (require.main === module) {
  runFrontierPipeline()
    .then((result) => {
      console.log(`AI 前沿周报流水线已完成：${result.pdf.outputPath}`);
    })
    .catch((error) => {
      console.error(error);
      process.exitCode = 1;
    });
}

module.exports = {
  runFrontierPipeline,
  normalizeReportDate,
};
