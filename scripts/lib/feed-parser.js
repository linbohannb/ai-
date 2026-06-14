function decodeXml(value) {
  return String(value)
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function textBetween(value, tagName) {
  const pattern = new RegExp(`<${escapeRegex(tagName)}[^>]*>([\\s\\S]*?)<\\/${escapeRegex(tagName)}>`, "i");
  const match = value.match(pattern);
  return match ? decodeXml(match[1].trim()) : "";
}

function stripHtml(value) {
  return String(value)
    .replace(/<img\b[^>]*>/gi, " ")
    .replace(/<\/?[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function stripFeedBoilerplate(value) {
  return String(value)
    .replace(/\s*The post .*? appeared first on .*?\.?\s*$/i, "")
    .trim();
}

function normalizeText(value) {
  return stripFeedBoilerplate(stripHtml(decodeXml(value)));
}

function parseRss(body, source) {
  return [...String(body).matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)].map((match) => {
    const item = match[1];

    return {
      source_id: source.id,
      source_type: source.type,
      company: source.company,
      themes: source.themes || [],
      title: normalizeText(textBetween(item, "title")),
      url: textBetween(item, "link"),
      published_at: textBetween(item, "pubDate"),
      summary: normalizeText(textBetween(item, "description")),
    };
  });
}

function parseFeed({ body, source }) {
  if (source.type !== "rss") {
    throw new Error(`Unsupported feed type: ${source.type}`);
  }

  return parseRss(body, source);
}

module.exports = { parseFeed };
