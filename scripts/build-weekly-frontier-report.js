const fs = require("node:fs");
const path = require("node:path");
const { createPaths } = require("./lib/frontier-config");
const { ensureDir } = require("./lib/frontier-fs");
const { renderWeeklyReportMarkdown } = require("./lib/weekly-report");
const { appendForecastCandidates } = require("./lib/forecast-log");

const SECTION_NAMES = ["compute", "agent", "coding", "science", "models"];
const IMPORTANCE_RANK = { high: 3, medium: 2, low: 1 };

function normalizeDate(value) {
  if (!value) {
    return "";
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return "";
  }

  return parsed.toISOString().slice(0, 10);
}

function shiftDate(dateString, deltaDays) {
  const [year, month, day] = String(dateString).split("-").map(Number);
  const shifted = new Date(Date.UTC(year, month - 1, day + deltaDays));
  return shifted.toISOString().slice(0, 10);
}

function readEventCardPaths(eventsDir) {
  const cardPaths = [];

  function walk(currentDir) {
    const entries = fs.readdirSync(currentDir, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = path.join(currentDir, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
        continue;
      }

      if (entry.isFile() && entry.name.endsWith(".md")) {
        cardPaths.push(fullPath);
      }
    }
  }

  if (fs.existsSync(eventsDir)) {
    walk(eventsDir);
  }

  return cardPaths.sort();
}

function cardDateFromPath(cardPath) {
  const fileName = path.basename(cardPath);
  const match = fileName.match(/^(\d{4}-\d{2}-\d{2})-/);
  return match ? match[1] : "";
}

function parseBracketList(rawValue) {
  const trimmed = String(rawValue || "").trim();
  if (!trimmed.startsWith("[") || !trimmed.endsWith("]")) {
    return trimmed ? [trimmed] : [];
  }

  return trimmed
    .slice(1, -1)
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function extractSectionBody(content, sectionTitle) {
  const pattern = new RegExp(`^## ${sectionTitle}\\r?\\n\\r?\\n([\\s\\S]*?)(?=\\r?\\n## |$)`, "m");
  const match = content.match(pattern);
  return match ? match[1].trim() : "";
}

function metadataValue(metadata, ...keys) {
  for (const key of keys) {
    if (Object.prototype.hasOwnProperty.call(metadata, key)) {
      return metadata[key];
    }
  }

  return "";
}

function normalizeCategory(value) {
  const raw = String(value || "").trim().toLowerCase();

  if (!raw) {
    return "";
  }

  if (raw === "模型" || raw === "model") {
    return "model";
  }

  if (raw === "算力" || raw === "compute") {
    return "compute";
  }

  if (raw === "芯片" || raw === "chip") {
    return "chip";
  }

  if (raw === "研究" || raw === "research") {
    return "research";
  }

  if (raw === "公司" || raw === "company") {
    return "company";
  }

  return raw;
}

function normalizeLevel(value) {
  const raw = String(value || "").trim().toLowerCase();

  if (!raw) {
    return "medium";
  }

  if (raw === "高" || raw === "high") {
    return "high";
  }

  if (raw === "低" || raw === "low") {
    return "low";
  }

  return "medium";
}

function normalizeBoolean(value, defaultValue = false) {
  const raw = String(value || "").trim().toLowerCase();

  if (!raw) {
    return defaultValue;
  }

  if (["yes", "true", "是"].includes(raw)) {
    return true;
  }

  if (["no", "false", "否"].includes(raw)) {
    return false;
  }

  return defaultValue;
}

function parseEventCard(cardPath) {
  const content = fs.readFileSync(cardPath, "utf8");
  const titleMatch = content.match(/^# (.+)$/m);
  const metadata = {};

  for (const line of content.split(/\r?\n/)) {
    if (line.startsWith("## ")) {
      break;
    }

    const match = line.match(/^- ([^:]+):\s*(.*)$/);
    if (match) {
      metadata[match[1].trim()] = match[2].trim();
    }
  }

  return {
    path: cardPath,
    fileName: path.basename(cardPath),
    content,
    title: titleMatch ? titleMatch[1].trim() : path.basename(cardPath, ".md"),
    date: normalizeDate(metadataValue(metadata, "date", "日期")),
    company: metadataValue(metadata, "company", "公司") || "Unknown",
    category: normalizeCategory(metadataValue(metadata, "category", "分类")),
    themes: parseBracketList(metadataValue(metadata, "themes", "主题")),
    entities: parseBracketList(metadataValue(metadata, "entities", "实体")),
    sourceUrl: metadataValue(metadata, "source_url", "来源链接"),
    sourceName: metadataValue(metadata, "source_name", "来源名称"),
    importance: normalizeLevel(metadataValue(metadata, "importance", "重要性")),
    confidence: normalizeLevel(metadataValue(metadata, "confidence", "置信度")),
    weeklyCandidate: normalizeBoolean(metadataValue(metadata, "weekly_candidate", "周报候选"), true),
    forecastCandidate: normalizeBoolean(metadataValue(metadata, "forecast_candidate", "预测候选"), false),
    summary: extractSectionBody(content, "一句话摘要") || extractSectionBody(content, "One-line Summary"),
    whyItMatters: extractSectionBody(content, "为什么重要") || extractSectionBody(content, "Why It Matters"),
  };
}

function compareCards(left, right) {
  if (left.date !== right.date) {
    return right.date.localeCompare(left.date);
  }

  const importanceDelta = (IMPORTANCE_RANK[right.importance] || 0) - (IMPORTANCE_RANK[left.importance] || 0);
  if (importanceDelta !== 0) {
    return importanceDelta;
  }

  return left.title.localeCompare(right.title);
}

function describeCard(card) {
  return card.title;
}

function collectKeywords(card) {
  return [
    card.category,
    card.company,
    card.title,
    card.summary,
    card.whyItMatters,
    ...card.themes,
    ...card.entities,
  ]
    .join(" ")
    .toLowerCase();
}

function classifyCard(card) {
  const keywords = collectKeywords(card);
  const assigned = new Set();

  if (
    keywords.includes("compute") ||
    keywords.includes("算力") ||
    keywords.includes("芯片") ||
    keywords.includes("chip") ||
    keywords.includes("gpu") ||
    keywords.includes("inference") ||
    keywords.includes("cluster") ||
    keywords.includes("datacenter") ||
    keywords.includes("infrastructure")
  ) {
    assigned.add("compute");
  }

  if (
    keywords.includes("agent") ||
    keywords.includes("智能体") ||
    keywords.includes("workflow") ||
    keywords.includes("工作流") ||
    keywords.includes("assistant") ||
    keywords.includes("autonomous") ||
    keywords.includes("任务执行") ||
    keywords.includes("task execution")
  ) {
    assigned.add("agent");
  }

  if (
    keywords.includes("coding") ||
    keywords.includes("编程") ||
    keywords.includes("codex") ||
    keywords.includes("developer") ||
    keywords.includes("repository") ||
    keywords.includes("software") ||
    keywords.includes("代码") ||
    keywords.includes("programming")
  ) {
    assigned.add("coding");
  }

  if (
    keywords.includes("science") ||
    keywords.includes("科学") ||
    keywords.includes("研究") ||
    keywords.includes("research") ||
    keywords.includes("biology") ||
    keywords.includes("physics") ||
    keywords.includes("simulation") ||
    keywords.includes("black hole")
  ) {
    assigned.add("science");
  }

  if (
    keywords.includes("model") ||
    keywords.includes("模型") ||
    keywords.includes("gemini") ||
    keywords.includes("gpt") ||
    keywords.includes("claude") ||
    keywords.includes("training") ||
    card.category === "model"
  ) {
    assigned.add("models");
  }

  return assigned;
}

function uniqueItems(items) {
  return [...new Set(items.filter(Boolean))];
}

function topSections(cards) {
  const buckets = {
    companies: [],
    models: [],
    compute: [],
    agent: [],
    coding: [],
    science: [],
    sources: [],
  };

  for (const card of cards) {
    const description = describeCard(card);
    const assigned = classifyCard(card);

    buckets.companies.push(description);

    for (const sectionName of SECTION_NAMES) {
      if (assigned.has(sectionName)) {
        buckets[sectionName].push(description);
      }
    }

    buckets.sources.push(card.sourceUrl || card.fileName);
  }

  for (const [key, values] of Object.entries(buckets)) {
    buckets[key] = uniqueItems(values);
  }

  return buckets;
}

function activeThemeLabels(sections) {
  return [
    sections.coding.length > 0 ? "AI 编程" : "",
    sections.agent.length > 0 ? "AI 智能体" : "",
    sections.compute.length > 0 ? "算力与芯片" : "",
    sections.science.length > 0 ? "AI 科学" : "",
    sections.models.length > 0 ? "模型" : "",
  ].filter(Boolean);
}

function buildSummary(cards, reportDate, windowStart, sections) {
  if (cards.length === 0) {
    return [`${windowStart} 至 ${reportDate} 的统计窗口内暂无事件卡进入本周周报。`];
  }

  const labels = activeThemeLabels(sections);
  const companies = uniqueItems(cards.map((card) => card.company)).length;
  const themeText = labels.length > 0 ? labels.join("、") : "公司动态";
  return [`本周共筛出 ${cards.length} 张事件卡，涉及 ${companies} 家公司，重点覆盖 ${themeText}。`];
}

function buildJudgments(cards, sections) {
  if (cards.length === 0) {
    return ["本周有效样本较少，周报以维持跟踪节奏和记录变化为主。"];
  }

  if (sections.coding.length > 0 || sections.agent.length > 0) {
    return ["本周最值得关注的主线，是工作流执行能力继续增强，尤其是 AI 编程工具正在吸收智能体能力。"];
  }

  if (sections.compute.length > 0) {
    return ["基础设施和推理部署能力，仍然是前沿 AI 产品推进速度最明确的约束条件。"];
  }

  if (sections.science.length > 0) {
    return ["面向科学研究的 AI 发布，当前仍更像战略信号，而不是大规模普及型产品。"];
  }

  return ["相较单一模型分数，本周更值得跟踪的是公司层面的产品推进和落地节奏。"];
}

function buildForecastCandidates(cards, sections) {
  const sourceCards = cards.slice(0, 3).map((card) => card.fileName);
  const themes = activeThemeLabels(sections).slice(0, 3);

  if (sections.coding.length > 0 || sections.agent.length > 0) {
    return [
      {
        prediction: "头部实验室会继续把 AI 编程推进到端到端任务执行。",
        themes: themes.length > 0 ? themes : ["AI 编程", "AI 智能体"],
        basis: [
          `本周窗口中共出现 ${sections.coding.length} 条 AI 编程相关事件和 ${sections.agent.length} 条 AI 智能体相关事件。`,
          ...(sourceCards.length > 0 ? [`代表性事件卡：${sourceCards.join("，")}。`] : []),
        ],
        validation: [
          "未来短期内出现新的发布，进一步扩展到仓库级或工作流级任务完成，而不只是单轮辅助。",
        ],
      },
    ];
  }

  if (sections.compute.length > 0) {
    return [
      {
        prediction: "算力提供方会继续把基础设施发布与推理效率叙事绑定在一起。",
        themes: themes.length > 0 ? themes : ["算力与芯片"],
        basis: [
          `本周共有 ${sections.compute.length} 条算力相关事件保持活跃。`,
          ...(sourceCards.length > 0 ? [`代表性事件卡：${sourceCards.join("，")}。`] : []),
        ],
        validation: [
          "后续周报再次出现新的基础设施发布或推理优化相关公告。",
        ],
      },
    ];
  }

  if (sections.science.length > 0) {
    return [
      {
        prediction: "AI 科学方向的发布在短期内仍会保持精选化，并以合作驱动为主。",
        themes: themes.length > 0 ? themes : ["AI 科学"],
        basis: [
          `本周共有 ${sections.science.length} 条 AI 科学相关信号进入周报。`,
          ...(sourceCards.length > 0 ? [`代表性事件卡：${sourceCards.join("，")}。`] : []),
        ],
        validation: [
          "后续周报继续通过具体机构合作来验证这一方向的持续推进。",
        ],
      },
    ];
  }

  return [
    {
      prediction: "头部公司会继续把产品更新包装成更具体的工作流执行收益。",
      themes: themes.length > 0 ? themes : ["公司动态"],
      basis: [
        `本周周报共汇总 ${cards.length} 条近期公司与产品动态。`,
      ],
      validation: [
        "后续周报继续强调工作流、采用率或交付效率，而不是孤立的功能演示。",
      ],
    },
  ];
}

function buildSections(cards, reportDate, windowStart) {
  const thematicSections = topSections(cards);
  const headlines = cards.map((card) => describeCard(card));
  const forecastCandidates = buildForecastCandidates(cards, thematicSections);

  return {
    sections: {
      summary: buildSummary(cards, reportDate, windowStart, thematicSections),
      headlines,
      companies: thematicSections.companies,
      models: thematicSections.models,
      compute: thematicSections.compute,
      agent: thematicSections.agent,
      coding: thematicSections.coding,
      science: thematicSections.science,
      judgments: buildJudgments(cards, thematicSections),
      forecasts: forecastCandidates.map((candidate) => candidate.prediction),
      sources: thematicSections.sources,
    },
    forecastCandidates,
  };
}

function buildWeeklyFrontierReport({ rootDir = path.resolve(__dirname, ".."), reportDate = normalizeDate(new Date()) } = {}) {
  const normalizedReportDate = normalizeDate(reportDate);
  const windowStart = shiftDate(normalizedReportDate, -6);
  const paths = createPaths(rootDir);
  const cards = readEventCardPaths(paths.eventsDir)
    .filter((cardPath) => {
      const cardDate = cardDateFromPath(cardPath);
      return cardDate && cardDate >= windowStart && cardDate <= normalizedReportDate;
    })
    .map(parseEventCard)
    .filter((card) => card.date && card.date >= windowStart && card.date <= normalizedReportDate)
    .sort(compareCards);
  const { sections, forecastCandidates } = buildSections(cards, normalizedReportDate, windowStart);
  const markdown = renderWeeklyReportMarkdown({
    reportDate: normalizedReportDate,
    windowLabel: `${windowStart} 至 ${normalizedReportDate}`,
    sections,
  });
  const markdownPath = path.join(paths.reportsMarkdownDir, `${normalizedReportDate}-weekly.md`);

  ensureDir(paths.reportsMarkdownDir);
  fs.writeFileSync(markdownPath, `${markdown}\n`, "utf8");

  appendForecastCandidates(paths.forecastLogPath, forecastCandidates, normalizedReportDate);

  return {
    markdownPath,
    headlineCount: sections.headlines.length,
  };
}

if (require.main === module) {
  try {
    const result = buildWeeklyFrontierReport();
    console.log(`周报 Markdown 已生成：${result.markdownPath}（共 ${result.headlineCount} 条头条）`);
  } catch (error) {
    console.error(error);
    process.exitCode = 1;
  }
}

module.exports = {
  buildWeeklyFrontierReport,
};
