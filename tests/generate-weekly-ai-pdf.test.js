const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

test("generateWeeklyPdf creates a PDF from the generated weekly markdown report", async () => {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "frontier-pdf-"));

  try {
    const reportsDir = path.join(tempRoot, "reports", "markdown");
    fs.mkdirSync(reportsDir, { recursive: true });
    fs.writeFileSync(
      path.join(reportsDir, "2026-06-11-weekly.md"),
      [
        "# AI 前沿周报 - 2026-06-11",
        "",
        "## 本周头条",
        "",
        "- OpenAI 发布了一条编程工作流",
        "",
      ].join("\n"),
      "utf8"
    );

    const { generateWeeklyPdf } = require("../generate-weekly-ai-pdf");
    const result = await generateWeeklyPdf({ rootDir: tempRoot, reportDate: "2026-06-11" });

    assert.equal(result.outputPath, path.join(tempRoot, "reports", "pdf", "2026-06-11-weekly.pdf"));
    assert.equal(fs.existsSync(result.outputPath), true);
    assert.ok(fs.statSync(result.outputPath).size > 0);
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
});
