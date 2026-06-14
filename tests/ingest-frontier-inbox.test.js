const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

test("ingestInbox converts a manual link note into a raw item manifest", async () => {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "frontier-ingest-"));
  const runDate = new Date("2026-06-12T03:04:05.000Z");
  const inboxDir = path.join(tempRoot, "data", "inbox", "links");

  try {
    fs.mkdirSync(inboxDir, { recursive: true });
    fs.writeFileSync(
      path.join(inboxDir, "openai-link.txt"),
      [
        "title: OpenAI model update",
        "url: https://example.com/openai-update",
        "company: OpenAI",
        "published_at: 2026-06-10T12:00:00.000Z",
        "themes: AI agent, AI coding",
        "",
        "Manual note summary for the weekly frontier scan.",
        "",
      ].join("\n"),
      "utf8"
    );

    const { ingestInbox } = require("../scripts/ingest-frontier-inbox");
    const result = await ingestInbox({ rootDir: tempRoot, runDate });

    const expectedPath = path.join(tempRoot, "data", "raw", "2026", "2026-06", "2026-06-12-manual.json");

    assert.equal(result.outputPath, expectedPath);
    assert.equal(result.count, 1);
    assert.equal(result.items.length, 1);
    assert.deepEqual(result.items[0], {
      title: "OpenAI model update",
      url: "https://example.com/openai-update",
      company: "OpenAI",
      themes: ["AI agent", "AI coding"],
      source_id: "manual-inbox",
      source_type: "manual",
      summary: "Manual note summary for the weekly frontier scan.",
      manual: true,
      published_at: "2026-06-10T12:00:00.000Z",
      captured_at: "2026-06-12T03:04:05.000Z",
    });

    const manifest = JSON.parse(fs.readFileSync(expectedPath, "utf8"));
    assert.equal(manifest.run_date, "2026-06-12T03:04:05.000Z");
    assert.deepEqual(manifest.items, result.items);
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
});

test("parseFrontmatterLikeFile treats a plain note as body text when no metadata block is present", () => {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "frontier-ingest-plain-"));
  const filePath = path.join(tempRoot, "plain-note.txt");

  try {
    fs.writeFileSync(
      filePath,
      [
        "This is a plain note without frontmatter.",
        "It should become the body instead of disappearing.",
      ].join("\n"),
      "utf8"
    );

    const { parseFrontmatterLikeFile } = require("../scripts/ingest-frontier-inbox");
    const parsed = parseFrontmatterLikeFile(filePath);

    assert.deepEqual(parsed.meta, {});
    assert.equal(
      parsed.body,
      "This is a plain note without frontmatter.\nIt should become the body instead of disappearing."
    );
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
});
