import { randomUUID } from "node:crypto";
import sanitizeHtml from "sanitize-html";

const fallbackSlugPattern = /[^a-z0-9]+/g;

export function normalizeDisplayName(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

export function slugify(value: string, maxLength: number): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/['’]/g, "")
    .toLowerCase()
    .replace(fallbackSlugPattern, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, maxLength)
    .replace(/-+$/g, "");
}

export function createSlug(
  value: string,
  fallbackPrefix: string,
  maxLength: number,
): string {
  return (
    slugify(value, maxLength) ||
    `${fallbackPrefix}-${randomUUID().replace(/-/g, "").slice(0, 8)}`
  );
}

const articleBodyOptions: sanitizeHtml.IOptions = {
  allowedTags: [
    "h2",
    "h3",
    "h4",
    "p",
    "br",
    "strong",
    "em",
    "b",
    "i",
    "u",
    "s",
    "blockquote",
    "ul",
    "ol",
    "li",
    "a",
    "figure",
    "figcaption",
    "img",
    "hr",
    "code",
    "pre",
    "table",
    "thead",
    "tbody",
    "tr",
    "th",
    "td",
  ],
  allowedAttributes: {
    a: ["href"],
    img: ["src", "alt", "title", "width", "height", "loading", "decoding"],
    th: ["colspan", "rowspan", "scope"],
    td: ["colspan", "rowspan"],
  },
  allowedSchemes: ["http", "https", "mailto", "tel"],
  allowedSchemesByTag: {
    a: ["http", "https", "mailto", "tel"],
    img: ["http", "https"],
  },
  allowProtocolRelative: false,
  transformTags: {
    a: (_tagName, attributes) => ({
      tagName: "a",
      attribs: {
        ...attributes,
        rel: "noopener noreferrer",
      },
    }),
    img: (_tagName, attributes) => ({
      tagName: "img",
      attribs: {
        ...attributes,
        loading: "lazy",
        decoding: "async",
      },
    }),
  },
};

export function sanitizeArticleBody(value: string): string {
  return sanitizeHtml(value, articleBodyOptions).trim();
}
