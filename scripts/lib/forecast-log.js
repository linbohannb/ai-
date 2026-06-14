const fs = require("node:fs");
const path = require("node:path");

function ensureForecastLog(forecastLogPath) {
  fs.mkdirSync(path.dirname(forecastLogPath), { recursive: true });

  if (!fs.existsSync(forecastLogPath)) {
    fs.writeFileSync(forecastLogPath, "# 预测跟踪\n", "utf8");
  }
}

function nextSequence(existingContent, reportDate) {
  const prefix = reportDate.replace(/-/g, "");
  const matches = [...existingContent.matchAll(new RegExp(`^## FC-${prefix}-(\\d{3})$`, "gm"))];
  const currentMax = matches.reduce((max, match) => Math.max(max, Number(match[1])), 0);
  return currentMax + 1;
}

function appendForecastCandidates(forecastLogPath, candidates, reportDate) {
  const normalizedCandidates = Array.isArray(candidates)
    ? candidates.filter((candidate) => candidate && candidate.prediction)
    : [];

  if (normalizedCandidates.length === 0) {
    return 0;
  }

  ensureForecastLog(forecastLogPath);
  const existingContent = fs.readFileSync(forecastLogPath, "utf8");
  const sequenceStart = nextSequence(existingContent, reportDate);
  const blocks = normalizedCandidates.map((candidate, index) => {
    const sequence = String(sequenceStart + index).padStart(3, "0");
    const themes = Array.isArray(candidate.themes) ? candidate.themes.filter(Boolean) : [];
    const basis = Array.isArray(candidate.basis) ? candidate.basis.filter(Boolean) : [];
    const validation = Array.isArray(candidate.validation) ? candidate.validation.filter(Boolean) : [];

    return [
      `## FC-${reportDate.replace(/-/g, "")}-${sequence}`,
      `- 创建日期: ${reportDate}`,
      "- 状态: open",
      `- 观察周期: ${candidate.horizon || "1-3 months"}`,
      `- 主题: [${themes.join(", ")}]`,
      "",
      "### 预测内容",
      candidate.prediction,
      "",
      "### 依据",
      ...(basis.length > 0 ? basis : ["- 基于本周周报归纳。"]).map((line) =>
        String(line).startsWith("- ") ? String(line) : `- ${line}`
      ),
      "",
      "### 验证标准",
      ...(validation.length > 0 ? validation : ["- 在后续周报中继续验证。"]).map((line) =>
        String(line).startsWith("- ") ? String(line) : `- ${line}`
      ),
      "",
      "### 回顾备注",
      "- 待补充",
      "",
    ].join("\n");
  });

  const prefix = existingContent.endsWith("\n") ? "" : "\n";
  fs.appendFileSync(forecastLogPath, `${prefix}${blocks.join("\n")}\n`, "utf8");
  return blocks.length;
}

module.exports = {
  appendForecastCandidates,
};
