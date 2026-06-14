const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

test("runFrontierPipeline executes the full weekly automation pipeline from one entrypoint", async () => {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "frontier-run-"));
  const runDate = new Date("2026-06-12T03:04:05.000Z");

  try {
    const sourcesDir = path.join(tempRoot, "data", "sources");
    fs.mkdirSync(sourcesDir, { recursive: true });
    fs.writeFileSync(
      path.join(sourcesDir, "source-catalog.json"),
      `${JSON.stringify(
        {
          generated_at: "2026-06-12T00:00:00+08:00",
          sources: [
            {
              id: "openai-blog",
              company: "OpenAI",
              type: "rss",
              url: "https://example.com/openai.xml",
              themes: ["AI agent", "AI coding"],
            },
          ],
        },
        null,
        2
      )}\n`,
      "utf8"
    );

    const inboxDir = path.join(tempRoot, "data", "inbox", "links");
    fs.mkdirSync(inboxDir, { recursive: true });
    fs.writeFileSync(
      path.join(inboxDir, "anthropic-note.md"),
      [
        "title: Anthropic ships a coding workflow",
        "url: https://example.com/anthropic",
        "company: Anthropic",
        "themes: AI coding, AI agent",
        "published_at: 2026-06-10T12:00:00.000Z",
        "",
        "Manual note captured for the weekly report.",
        "",
      ].join("\n"),
      "utf8"
    );

    const { runFrontierPipeline } = require("../scripts/run-frontier-pipeline");
    const result = await runFrontierPipeline({
      rootDir: tempRoot,
      runDate,
      reportDate: "2026-06-12",
      fetchImpl: async (url) => {
        assert.equal(url, "https://example.com/openai.xml");

        return {
          ok: true,
          async text() {
            return `
              <rss><channel>
                <item>
                  <title>OpenAI ships an agent workflow</title>
                  <link>https://example.com/openai-agent</link>
                  <pubDate>Thu, 11 Jun 2026 00:00:00 GMT</pubDate>
                  <description>OpenAI adds agent workflow capabilities.</description>
                </item>
              </channel></rss>
            `;
          },
        };
      },
    });

    assert.equal(result.reportDate, "2026-06-12");
    assert.equal(result.collect.count, 1);
    assert.equal(result.ingest.count, 1);
    assert.equal(result.events.created.length, 2);
    assert.equal(fs.existsSync(result.collect.outputPath), true);
    assert.equal(fs.existsSync(result.ingest.outputPath), true);
    assert.equal(fs.existsSync(result.weekly.markdownPath), true);
    assert.equal(fs.existsSync(result.pdf.outputPath), true);
    assert.equal(fs.existsSync(path.join(tempRoot, "文档与记忆", "ai_information_collect.md")), true);
    assert.equal(
      result.weekly.markdownPath,
      path.join(tempRoot, "reports", "markdown", "2026-06-12-weekly.md")
    );
    assert.equal(result.pdf.outputPath, path.join(tempRoot, "reports", "pdf", "2026-06-12-weekly.pdf"));
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
});

test("package.json exposes frontier:run for cron automations", () => {
  const packageJson = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "package.json"), "utf8"));

  assert.equal(packageJson.scripts["frontier:run"], "node scripts/run-frontier-pipeline.js");
});

test("runFrontierPipeline keeps producing outputs when one source fetch fails", async () => {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "frontier-run-partial-"));
  const runDate = new Date("2026-06-12T03:04:05.000Z");

  try {
    const sourcesDir = path.join(tempRoot, "data", "sources");
    fs.mkdirSync(sourcesDir, { recursive: true });
    fs.writeFileSync(
      path.join(sourcesDir, "source-catalog.json"),
      `${JSON.stringify(
        {
          generated_at: "2026-06-12T00:00:00+08:00",
          sources: [
            {
              id: "openai-blog",
              company: "OpenAI",
              type: "rss",
              url: "https://example.com/openai.xml",
              themes: ["AI agent", "AI coding"],
            },
            {
              id: "google-blog",
              company: "Google",
              type: "rss",
              url: "https://example.com/google.xml",
              themes: ["AI agent"],
            },
          ],
        },
        null,
        2
      )}\n`,
      "utf8"
    );

    const { runFrontierPipeline } = require("../scripts/run-frontier-pipeline");
    const result = await runFrontierPipeline({
      rootDir: tempRoot,
      runDate,
      reportDate: "2026-06-12",
      fetchImpl: async (url) => {
        if (url === "https://example.com/openai.xml") {
          return {
            ok: true,
            async text() {
              return `
                <rss><channel>
                  <item>
                    <title>OpenAI ships an agent workflow</title>
                    <link>https://example.com/openai-agent</link>
                    <pubDate>Thu, 11 Jun 2026 00:00:00 GMT</pubDate>
                    <description>OpenAI adds agent workflow capabilities.</description>
                  </item>
                </channel></rss>
              `;
            },
          };
        }

        throw new TypeError("fetch failed");
      },
    });

    assert.equal(result.collect.count, 1);
    assert.equal(result.collect.failedSources.length, 1);
    assert.equal(result.collect.failedSources[0].source.id, "google-blog");
    assert.equal(fs.existsSync(result.weekly.markdownPath), true);
    assert.equal(fs.existsSync(result.pdf.outputPath), true);
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
});
