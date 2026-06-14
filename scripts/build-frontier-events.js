const fs = require("node:fs");
const path = require("node:path");
const { createPaths } = require("./lib/frontier-config");
const { ensureDir, readJson } = require("./lib/frontier-fs");
const { createEventCardMarkdown, eventCardPath } = require("./lib/event-card");

function flattenRawFiles(rawDir) {
  const files = [];

  function walk(currentDir) {
    const entries = fs.readdirSync(currentDir, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = path.join(currentDir, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
        continue;
      }

      if (entry.isFile() && entry.name.endsWith(".json")) {
        files.push(fullPath);
      }
    }
  }

  if (fs.existsSync(rawDir)) {
    walk(rawDir);
  }

  return files;
}

function buildFrontierEvents({ rootDir = path.resolve(__dirname, "..") } = {}) {
  const paths = createPaths(rootDir);
  const rawFiles = flattenRawFiles(paths.rawDir);
  const created = [];

  for (const rawFile of rawFiles) {
    const payload = readJson(rawFile);
    const items = Array.isArray(payload.items) ? payload.items : [];

    for (const item of items) {
      const markdown = createEventCardMarkdown({
        ...item,
        source_name: item.source_name || item.company || item.source_id || "Unknown",
        source_url: item.source_url || item.url || "",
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
  try {
    const result = buildFrontierEvents();
    console.log(`Built ${result.created.length} event cards`);
  } catch (error) {
    console.error(error);
    process.exitCode = 1;
  }
}

module.exports = {
  buildFrontierEvents,
  flattenRawFiles,
};
