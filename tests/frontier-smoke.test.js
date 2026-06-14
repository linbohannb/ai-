const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

test("ai_information_collect keeps only long-term system memory fields", () => {
  const content = fs.readFileSync(
    path.join(__dirname, "..", "文档与记忆", "ai_information_collect.md"),
    "utf8"
  );

  assert.match(content, /^# AI 信息收集/m);
  assert.match(content, /## 系统状态/);
  assert.match(content, /## 开放预测主题/);
  assert.match(content, /## 已知限制/);
  assert.doesNotMatch(content, /Generated daily AI news PDF report/);
  assert.doesNotMatch(content, /Generated weekly Chinese AI news PDF report/);
});
