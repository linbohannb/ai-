const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

test("parseFeed normalizes RSS items into a common shape", () => {
  const rss = `
    <rss><channel>
      <item>
        <title>OpenAI ships a new coding workflow</title>
        <link>https://example.com/openai-coding</link>
        <pubDate>Wed, 11 Jun 2026 08:00:00 GMT</pubDate>
        <description>Agentic coding update</description>
      </item>
    </channel></rss>
  `;

  const { parseFeed } = require("../scripts/lib/feed-parser");
  const items = parseFeed({
    body: rss,
    source: {
      id: "openai-blog",
      company: "OpenAI",
      type: "rss",
      themes: ["AI agent", "AI coding"],
    },
  });

  assert.equal(items.length, 1);
  assert.deepEqual(items[0], {
    source_id: "openai-blog",
    source_type: "rss",
    company: "OpenAI",
    themes: ["AI agent", "AI coding"],
    title: "OpenAI ships a new coding workflow",
    url: "https://example.com/openai-coding",
    published_at: "Wed, 11 Jun 2026 08:00:00 GMT",
    summary: "Agentic coding update",
  });
});

test("parseFeed cleans CDATA HTML boilerplate and numeric entities", () => {
  const rss = `
    <rss><channel>
      <item>
        <title>Meta&#8217;s platform update&#8230;</title>
        <link>https://example.com/meta-update</link>
        <pubDate>Wed, 11 Jun 2026 08:00:00 GMT</pubDate>
        <description><![CDATA[
          <p>Launch <strong>details</strong> with <img src="hero.jpg" alt="hero"> visuals.</p>
          <p>The post <a href="https://example.com/meta-update">Meta's platform update</a> appeared first on <a href="https://example.com">Engineering at Meta</a>.</p>
        ]]></description>
      </item>
    </channel></rss>
  `;

  const { parseFeed } = require("../scripts/lib/feed-parser");
  const items = parseFeed({
    body: rss,
    source: {
      id: "meta-engineering",
      company: "Meta",
      type: "rss",
      themes: ["AI agent", "compute"],
    },
  });

  assert.equal(items.length, 1);
  assert.equal(items[0].title, "Meta\u2019s platform update\u2026");
  assert.equal(items[0].summary, "Launch details with visuals.");
});

test("parseFeed throws for unsupported feed types", () => {
  const { parseFeed } = require("../scripts/lib/feed-parser");

  assert.throws(
    () =>
      parseFeed({
        body: "<feed></feed>",
        source: { id: "google-blog", company: "Google", type: "atom" },
      }),
    /Unsupported feed type: atom/
  );
});

test("collectSources writes a dated raw manifest with captured_at fields", async () => {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "frontier-collect-"));
  const runDate = new Date("2026-06-12T03:04:05.000Z");

  try {
    fs.mkdirSync(path.join(tempRoot, "data", "sources"), { recursive: true });
    fs.writeFileSync(
      path.join(tempRoot, "data", "sources", "source-catalog.json"),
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

    const { collectSources } = require("../scripts/collect-frontier-sources");
    const result = await collectSources({
      rootDir: tempRoot,
      runDate,
      fetchImpl: async (url) => {
        assert.equal(url, "https://example.com/openai.xml");

        return {
          ok: true,
          async text() {
            return `
              <rss><channel>
                <item>
                  <title>OpenAI ships a new coding workflow</title>
                  <link>https://example.com/openai-coding</link>
                  <pubDate>Wed, 11 Jun 2026 08:00:00 GMT</pubDate>
                  <description>Agentic coding update</description>
                </item>
              </channel></rss>
            `;
          },
        };
      },
    });

    const expectedPath = path.join(tempRoot, "data", "raw", "2026", "2026-06", "2026-06-12-sources.json");
    assert.equal(result.outputPath, expectedPath);
    assert.equal(result.count, 1);

    const manifest = JSON.parse(fs.readFileSync(expectedPath, "utf8"));
    assert.equal(manifest.run_date, "2026-06-12T03:04:05.000Z");
    assert.equal(manifest.items.length, 1);
    assert.equal(manifest.items[0].captured_at, "2026-06-12T03:04:05.000Z");
    assert.equal(manifest.items[0].source_id, "openai-blog");
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
});

test("collectSources throws on non-OK fetch responses", async () => {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "frontier-collect-error-"));

  try {
    fs.mkdirSync(path.join(tempRoot, "data", "sources"), { recursive: true });
    fs.writeFileSync(
      path.join(tempRoot, "data", "sources", "source-catalog.json"),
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

    const { collectSources } = require("../scripts/collect-frontier-sources");

    await assert.rejects(
      () =>
        collectSources({
          rootDir: tempRoot,
          fetchImpl: async () => ({
            ok: false,
            status: 404,
            statusText: "Not Found",
            async text() {
              return "missing";
            },
          }),
        }),
      /Failed to fetch source openai-blog: 404 Not Found/
    );
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
});

test("source catalog uses the working Google AI RSS feed", () => {
  const catalog = JSON.parse(
    fs.readFileSync(path.join(__dirname, "..", "data", "sources", "source-catalog.json"), "utf8")
  );

  const googleSource = catalog.sources.find((source) => source.id === "google-blog");
  assert.ok(googleSource);
  assert.equal(googleSource.url, "https://blog.google/technology/ai/rss/");
});
