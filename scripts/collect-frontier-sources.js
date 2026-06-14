const path = require("node:path");
const { createPaths } = require("./lib/frontier-config");
const { ensureDir, readJson, writeJson } = require("./lib/frontier-fs");
const { parseFeed } = require("./lib/feed-parser");

function toUtcDateParts(runDate) {
  const year = String(runDate.getUTCFullYear());
  const month = String(runDate.getUTCMonth() + 1).padStart(2, "0");
  const day = String(runDate.getUTCDate()).padStart(2, "0");

  return {
    year,
    yearMonth: `${year}-${month}`,
    dateStamp: `${year}-${month}-${day}`,
  };
}

async function collectSources({
  rootDir = path.resolve(__dirname, ".."),
  fetchImpl = globalThis.fetch,
  runDate = new Date(),
  continueOnError = false,
} = {}) {
  const paths = createPaths(rootDir);
  const catalog = readJson(paths.sourceCatalogPath);
  const capturedAt = runDate.toISOString();
  const items = [];
  const failedSources = [];

  for (const source of catalog.sources) {
    try {
      const response = await fetchImpl(source.url);
      if (!response || typeof response.text !== "function") {
        throw new Error(`Invalid response for source: ${source.id}`);
      }
      if ("ok" in response && !response.ok) {
        const status = response.status ?? "unknown";
        const statusText = response.statusText ? ` ${response.statusText}` : "";
        throw new Error(`Failed to fetch source ${source.id}: ${status}${statusText}`);
      }

      const body = await response.text();
      const parsedItems = parseFeed({ body, source });
      items.push(...parsedItems.map((item) => ({ ...item, captured_at: capturedAt })));
    } catch (error) {
      if (!continueOnError) {
        throw error;
      }

      failedSources.push({
        source,
        message: error instanceof Error ? error.message : String(error),
      });
    }
  }

  const { year, yearMonth, dateStamp } = toUtcDateParts(runDate);
  const outputDir = ensureDir(path.join(paths.rawDir, year, yearMonth));
  const outputPath = path.join(outputDir, `${dateStamp}-sources.json`);

  writeJson(outputPath, {
    run_date: capturedAt,
    items,
  });

  return { outputPath, count: items.length, failedSources };
}

if (require.main === module) {
  collectSources()
    .then((result) => {
      console.log(`Collected ${result.count} feed items into ${result.outputPath}`);
    })
    .catch((error) => {
      console.error(error);
      process.exitCode = 1;
    });
}

module.exports = { collectSources };
