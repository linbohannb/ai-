const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

test("setupWorkspace creates required frontier directories and starter files", () => {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "frontier-workspace-"));
  const memoryPath = path.join(tempRoot, "文档与记忆", "ai_information_collect.md");

  try {
    const { setupWorkspace } = require("../scripts/setup-frontier-workspace");

    const firstRun = setupWorkspace({ rootDir: tempRoot });

    const requiredDirs = [
      path.join(tempRoot, "data", "inbox", "links"),
      path.join(tempRoot, "data", "inbox", "pdfs"),
      path.join(tempRoot, "data", "inbox", "screenshots"),
      path.join(tempRoot, "data", "inbox", "notes"),
      path.join(tempRoot, "data", "raw"),
      path.join(tempRoot, "data", "events"),
      path.join(tempRoot, "data", "weekly"),
      path.join(tempRoot, "data", "sources"),
      path.join(tempRoot, "data", "forecasts"),
      path.join(tempRoot, "reports", "markdown"),
      path.join(tempRoot, "reports", "pdf"),
      path.join(tempRoot, "文档与记忆"),
    ];

    requiredDirs.forEach((dirPath) => {
      assert.equal(fs.existsSync(dirPath), true, `expected directory to exist: ${dirPath}`);
    });

    const sourceCatalog = JSON.parse(
      fs.readFileSync(path.join(tempRoot, "data", "sources", "source-catalog.json"), "utf8")
    );
    assert.deepEqual(sourceCatalog, { generated_at: null, sources: [] });

    assert.equal(
      fs.readFileSync(path.join(tempRoot, "data", "forecasts", "forecast-log.md"), "utf8"),
      "# 预测跟踪\n"
    );

    const starterMemory = fs.readFileSync(memoryPath, "utf8");
    assert.equal(starterMemory.includes("## 系统状态"), true);
    assert.equal(starterMemory.includes("## 开放预测主题"), true);
    assert.equal(firstRun.created.includes(path.join(tempRoot, "data", "inbox", "links")), true);

    const customMemory = "# Custom Memory\n\nKeep this content.\n";
    const customSourceCatalog = {
      generated_at: "2026-06-12T00:00:00.000Z",
      sources: [{ slug: "custom-source", title: "Custom Source" }],
    };
    const customSourceCatalogJson = `${JSON.stringify(customSourceCatalog, null, 2)}\n`;
    const customForecastLog = "# 预测跟踪\n\n- 保留这条记录。\n";

    fs.writeFileSync(memoryPath, customMemory, "utf8");
    fs.writeFileSync(
      path.join(tempRoot, "data", "sources", "source-catalog.json"),
      customSourceCatalogJson,
      "utf8"
    );
    fs.writeFileSync(path.join(tempRoot, "data", "forecasts", "forecast-log.md"), customForecastLog, "utf8");

    const secondRun = setupWorkspace({ rootDir: tempRoot });

    assert.equal(fs.readFileSync(memoryPath, "utf8"), customMemory);
    assert.equal(
      fs.readFileSync(path.join(tempRoot, "data", "sources", "source-catalog.json"), "utf8"),
      customSourceCatalogJson
    );
    assert.equal(
      fs.readFileSync(path.join(tempRoot, "data", "forecasts", "forecast-log.md"), "utf8"),
      customForecastLog
    );
    assert.equal(secondRun.paths.memoryPath, memoryPath);
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
});
