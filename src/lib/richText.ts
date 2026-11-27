/** Allow only simple formatting tags from the admin rich-text editor. */
const ALLOWED_TAGS = new Set([
  "b",
  "strong",
  "i",
  "em",
  "u",
  "s",
  "ul",
  "ol",
  "li",
  "p",
  "br",
  "div",
  "span",
]);

export function stripHtml(value?: string | null): string {
  return String(value || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function sanitizeRichHtml(value?: string | null): string {
  const raw = String(value || "").trim();
  if (!raw) return "";

  // Plain text (legacy) — escape and keep line breaks
  if (!/<[a-z][\s\S]*>/i.test(raw)) {
    return raw
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/\n/g, "<br>");
  }

  if (typeof window === "undefined") {
    // Lightweight server sanitize: strip disallowed tags / attributes
    return raw
      .replace(/<\/?script\b[^>]*>/gi, "")
      .replace(/ on\w+="[^"]*"/gi, "")
      .replace(/ on\w+='[^']*'/gi, "")
      .replace(/javascript:/gi, "");
  }

  const template = document.createElement("template");
  template.innerHTML = raw;

  function walk(node: Node) {
    const children = Array.from(node.childNodes);
    for (const child of children) {
      if (child.nodeType === Node.ELEMENT_NODE) {
        const el = child as HTMLElement;
        const tag = el.tagName.toLowerCase();
        if (!ALLOWED_TAGS.has(tag)) {
          while (el.firstChild) node.insertBefore(el.firstChild, el);
          node.removeChild(el);
          continue;
        }
        // Drop all attributes (styles/events/hrefs)
        for (const attr of Array.from(el.attributes)) {
          el.removeAttribute(attr.name);
        }
        walk(el);
      } else if (child.nodeType === Node.COMMENT_NODE) {
        node.removeChild(child);
      }
    }
  }

  walk(template.content);
  return template.innerHTML;
}

export function hasRichHtml(value?: string | null): boolean {
  return /<[a-z][\s\S]*>/i.test(String(value || ""));
}
