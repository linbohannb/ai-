const path = require("node:path");
const { slugify } = require("./frontier-fs");

const MODEL_COMPANIES = new Set(["OpenAI", "Anthropic", "Google", "Google DeepMind", "DeepMind", "Microsoft", "Meta"]);

function normalizeThemeLabel(theme) {
  const value = String(theme || "").trim().toLowerCase();

  if (!value) {
    return "";
  }

  if (value === "ai agent") {
    return "AI 智能体";
  }

  if (value === "ai coding") {
    return "AI 编程";
  }

  if (value === "ai for science") {
    return "AI 科学";
  }

  if (value === "compute") {
    return "算力";
  }

  if (value === "chips" || value === "chip") {
    return "芯片";
  }

  return String(theme).trim();
}

function categoryLabel(category) {
  const value = String(category || "").toLowerCase();

  if (value === "compute") {
    return "算力";
  }

  if (value === "chip") {
    return "芯片";
  }

  if (value === "research") {
    return "研究";
  }

  if (value === "model") {
    return "模型";
  }

  return "公司";
}

function sourceTypeLabel(sourceType) {
  const value = String(sourceType || "").toLowerCase();

  if (value === "rss") {
    return "RSS";
  }

  if (value === "manual") {
    return "手动";
  }

  return value ? String(sourceType).toUpperCase() : "未知";
}

function levelLabel(level) {
  const value = String(level || "").toLowerCase();

  if (value === "high") {
    return "高";
  }

  if (value === "low") {
    return "低";
  }

  return "中";
}

function yesNoLabel(value) {
  return value ? "是" : "否";
}

function normalizeEventDate(value) {
  const fallback = "1970-01-01";
  if (!value) {
    return fallback;
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return fallback;
  }

  return parsed.toISOString().slice(0, 10);
}

function detectCategory(item = {}) {
  const company = item.company || "";
  const themes = Array.isArray(item.themes) ? item.themes : [];
  const normalizedThemes = themes.map((theme) => String(theme).toLowerCase());

  if (normalizedThemes.some((theme) => theme.includes("compute"))) {
    return "compute";
  }

  if (normalizedThemes.some((theme) => theme.includes("chip"))) {
    return "chip";
  }

  if (
    normalizedThemes.some((theme) => theme.includes("research")) ||
    normalizedThemes.some((theme) => theme.includes("science"))
  ) {
    return "research";
  }

  if (
    normalizedThemes.some((theme) => theme.includes("model")) ||
    MODEL_COMPANIES.has(company)
  ) {
    return "model";
  }

  return "company";
}

function createEventCardMarkdown(item = {}) {
  const date = normalizeEventDate(item.date || item.published_at);
  const category = item.category || detectCategory(item);
  const entities = Array.isArray(item.entities) && item.entities.length > 0 ? item.entities : [item.company].filter(Boolean);
  const themes = (Array.isArray(item.themes) ? item.themes : []).map(normalizeThemeLabel).filter(Boolean);
  const sourceUrl = item.source_url || item.url || "";
  const sourceName = item.source_name || item.company || "未知";
  const facts = Array.isArray(item.facts) && item.facts.length > 0 ? item.facts : ["已抓取来源，待纳入每周复盘。"];
  const signals = Array.isArray(item.signals) && item.signals.length > 0 ? item.signals : ["可作为 AI 前沿跟踪候选信号。"];
  const whyItMatters = item.why_it_matters || "用于跟踪竞争信号、能力变化或基础设施层面的影响。";

  const lines = [
    `# ${item.title || "未命名事件"}`,
    "",
    `- 日期: ${date}`,
    `- 抓取时间: ${item.captured_at || ""}`,
    `- 公司: ${item.company || "未知"}`,
    `- 实体: [${entities.join(", ")}]`,
    `- 分类: ${categoryLabel(category)}`,
    `- 主题: [${themes.join(", ")}]`,
    `- 来源类型: ${sourceTypeLabel(item.source_type)}`,
    `- 来源名称: ${sourceName}`,
    `- 来源链接: ${sourceUrl}`,
    `- 重要性: ${levelLabel(item.importance)}`,
    `- 置信度: ${levelLabel(item.confidence)}`,
    `- 周报候选: ${yesNoLabel(item.weekly_candidate !== false)}`,
    `- 预测候选: ${yesNoLabel(Boolean(item.forecast_candidate))}`,
    "",
    "## 一句话摘要",
    "",
    item.summary || "摘要待补充。",
    "",
    "## 为什么重要",
    "",
    whyItMatters,
    "",
    "## 核心事实",
    "",
    ...facts.map((fact) => (String(fact).startsWith("- ") ? String(fact) : `- ${fact}`)),
    "",
    "## 观察信号",
    "",
    ...signals.map((signal) => (String(signal).startsWith("- ") ? String(signal) : `- ${signal}`)),
    "",
    "## 相关链接",
    "",
    `- ${sourceUrl}`,
    "",
  ];

  return lines.join("\n");
}

function eventCardPath(eventsDir, item = {}) {
  const date = normalizeEventDate(item.date || item.published_at);
  const year = date.slice(0, 4);
  const yearMonth = date.slice(0, 7);
  const slug = slugify(`${item.company || "unknown"}-${item.title || "event"}`) || "event";

  return path.join(eventsDir, year, yearMonth, `${date}-${slug}.md`);
}

module.exports = {
  detectCategory,
  createEventCardMarkdown,
  eventCardPath,
  normalizeEventDate,
};
