const { marked } = require("marked");

// A passage ends with its source on a line of its own, in *italics*.
const SOURCE = /\n\*([^\n]+)\*\s*$/;
const plain = markdown => markdown.replace(/[*_]/g, "").replace(/\s+/g, " ").trim();
const shorten = (text, limit) => text.length <= limit ? text : `${text.slice(0, limit).replace(/\s+\S*$/, "")}…`;
const slugify = text => text.normalize("NFKD").toLowerCase()
  .replace(/[\u0300-\u036f'’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// Passages are separated by blank lines; line breaks inside one are kept.
// The address comes from the source, not the position, so reordering the file
// does not break a shared link. A second passage from one source takes "-2".
module.exports = function parseQuotes(markdown) {
  const used = new Map();
  return markdown.trim().split(/\n\s*\n/).map(passage => {
    const source = passage.match(SOURCE)?.[1];
    const text = plain(passage.replace(SOURCE, ""));
    const title = source ? plain(source) : shorten(text, 50);
    const base = slugify(title) || "quote";
    const count = (used.get(base) ?? 0) + 1;
    used.set(base, count);
    return {
      html: marked.parse(passage, { breaks: true }),
      title,
      summary: shorten(text, 200),
      url: `/quotes/${count === 1 ? base : `${base}-${count}`}/`,
    };
  });
};
