const fs = require("node:fs");
const path = require("node:path");
const { createPaths } = require("./lib/frontier-config");
const { ensureDir, writeJson } = require("./lib/frontier-fs");

function parseFrontmatterLikeFile(filePath) {
  const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);
  const meta = {};
  let bodyStart = 0;
  let sawMetadata = false;
  const metadataKeyPattern = /^[A-Za-z0-9_-]+\s*:/;

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    if (!line.trim()) {
      if (sawMetadata) {
        bodyStart = index + 1;
      }
      break;
    }

    if (!metadataKeyPattern.test(line)) {
      bodyStart = sawMetadata ? index : 0;
      break;
    }

    const separatorIndex = line.indexOf(":");
    const key = line.slice(0, separatorIndex).trim();
    const value = line.slice(separatorIndex + 1).trim();
    meta[key] = value;
    sawMetadata = true;
    bodyStart = index + 1;
  }

  return {
    meta,
    body: lines.slice(bodyStart).join("\n").trim(),
  };
}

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

async function ingestInbox({
  rootDir = path.resolve(__dirname, ".."),
  runDate = new Date(),
} = {}) {
  const paths = createPaths(rootDir);
  const capturedAt = runDate.toISOString();
  const items = [];

  if (fs.existsSync(paths.inboxLinksDir)) {
    const fileNames = fs.readdirSync(paths.inboxLinksDir);

    for (const fileName of fileNames) {
      const filePath = path.join(paths.inboxLinksDir, fileName);
      const stats = fs.statSync(filePath);
      if (!stats.isFile()) {
        continue;
      }

      const parsed = parseFrontmatterLikeFile(filePath);
      items.push({
        title: parsed.meta.title || fileName,
        url: parsed.meta.url || "",
        company: parsed.meta.company || "Manual",
        themes: parsed.meta.themes
          ? parsed.meta.themes.split(",").map((value) => value.trim()).filter(Boolean)
          : [],
        source_id: "manual-inbox",
        source_type: "manual",
        summary: parsed.body,
        manual: true,
        published_at: parsed.meta.published_at || parsed.meta.date || capturedAt,
        captured_at: capturedAt,
      });
    }
  }

  const { year, yearMonth, dateStamp } = toUtcDateParts(runDate);
  const outputDir = ensureDir(path.join(paths.rawDir, year, yearMonth));
  const outputPath = path.join(outputDir, `${dateStamp}-manual.json`);

  writeJson(outputPath, {
    run_date: capturedAt,
    items,
  });

  return { outputPath, count: items.length, items };
}

if (require.main === module) {
  ingestInbox()
    .then((result) => {
      console.log(`Ingested ${result.count} manual inbox items into ${result.outputPath}`);
    })
    .catch((error) => {
      console.error(error);
      process.exitCode = 1;
    });
}

module.exports = {
  parseFrontmatterLikeFile,
  ingestInbox,
};
