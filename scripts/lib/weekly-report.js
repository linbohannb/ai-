const SECTION_ORDER = [
  ["执行摘要", "summary"],
  ["本周头条", "headlines"],
  ["公司动态", "companies"],
  ["模型进展", "models"],
  ["算力与芯片", "compute"],
  ["AI 智能体", "agent"],
  ["AI 编程", "coding"],
  ["AI 科学", "science"],
  ["本周判断", "judgments"],
  ["候选预测", "forecasts"],
  ["来源链接", "sources"],
];

function renderSection(title, items) {
  const normalizedItems = Array.isArray(items) ? items.filter(Boolean) : [];
  const lines = [`## ${title}`, ""];

  if (normalizedItems.length === 0) {
    lines.push("- 本周暂无。", "");
    return lines.join("\n");
  }

  for (const item of normalizedItems) {
    lines.push(String(item).startsWith("- ") ? String(item) : `- ${item}`);
  }

  lines.push("");
  return lines.join("\n");
}

function renderWeeklyReportMarkdown({ reportDate, windowLabel, sections = {} }) {
  const parts = [
    `# AI 前沿周报 - ${reportDate}`,
    "",
    `- 时间窗口: ${windowLabel}`,
    "",
  ];

  for (const [title, key] of SECTION_ORDER) {
    parts.push(renderSection(title, sections[key] || []));
  }

  return parts.join("\n");
}

module.exports = {
  renderSection,
  renderWeeklyReportMarkdown,
};
