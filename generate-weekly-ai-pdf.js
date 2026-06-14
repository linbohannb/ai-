const fs = require("node:fs");
const path = require("node:path");
const PDFDocument = require("pdfkit");
const { createPaths } = require("./scripts/lib/frontier-config");
const { ensureDir } = require("./scripts/lib/frontier-fs");

const DEFAULT_FONT_PATH = "C:\\Windows\\Fonts\\NotoSansSC-VF.ttf";

function renderMarkdownLines(doc, markdown) {
  const lines = String(markdown).split(/\r?\n/);
  const textWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();

    if (!line.trim()) {
      doc.moveDown(0.4);
      continue;
    }

    if (line.startsWith("# ")) {
      doc.moveDown(0.8);
      doc.fontSize(20).fillColor("#0f172a").text(line.slice(2), {
        width: textWidth,
      });
      continue;
    }

    if (line.startsWith("## ")) {
      doc.moveDown(0.6);
      doc.fontSize(14).fillColor("#1d4ed8").text(line.slice(3), {
        width: textWidth,
      });
      continue;
    }

    if (line.startsWith("- ")) {
      doc.fontSize(11).fillColor("#111827").text(`- ${line.slice(2)}`, {
        width: textWidth,
        indent: 12,
        lineGap: 2,
      });
      continue;
    }

    doc.fontSize(11).fillColor("#111827").text(line, {
      width: textWidth,
      lineGap: 2,
    });
  }
}

async function generateWeeklyPdf({
  rootDir = __dirname,
  reportDate = new Date().toISOString().slice(0, 10),
} = {}) {
  const paths = createPaths(rootDir);
  const markdownPath = path.join(paths.reportsMarkdownDir, `${reportDate}-weekly.md`);
  const outputPath = path.join(paths.reportsPdfDir, `${reportDate}-weekly.pdf`);
  const markdown = fs.readFileSync(markdownPath, "utf8");

  ensureDir(paths.reportsPdfDir);

  await new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: "A4",
      margins: { top: 56, bottom: 56, left: 56, right: 56 },
      info: {
        Title: `AI 前沿周报 - ${reportDate}`,
        Author: "Codex",
        Subject: "AI 前沿每周跟踪报告",
      },
    });
    const stream = fs.createWriteStream(outputPath);

    doc.pipe(stream);

    if (fs.existsSync(DEFAULT_FONT_PATH)) {
      doc.registerFont("sans", DEFAULT_FONT_PATH);
      doc.font("sans");
    }

    renderMarkdownLines(doc, markdown);
    doc.end();

    stream.on("finish", resolve);
    stream.on("error", reject);
  });

  return { outputPath };
}

if (require.main === module) {
  generateWeeklyPdf()
    .then((result) => {
      console.log(`周报 PDF 已生成：${result.outputPath}`);
    })
    .catch((error) => {
      console.error(error);
      process.exitCode = 1;
    });
}

module.exports = {
  generateWeeklyPdf,
  renderMarkdownLines,
};
