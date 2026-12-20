const { readFileSync } = require("node:fs");
const matter = require("gray-matter");
const { marked } = require("marked");
const parseQuotes = require("../lib/quotes");

// Every sheet on the homepage is Markdown. Which file feeds which sheet is set
// in data/sources.json (paths from the repo root), so a note can move or be
// swapped without touching code. It is read on every build rather than
// required, so `pnpm start` picks up an edit to it without a restart.
const render = path => marked.parse(matter(readFileSync(path, "utf8")).content);

// Each passage in the quotes file is a sheet of its own on the desk, linking to
// a page of its own (src/quote.njk).

module.exports = function () {
  const { quotes: quotesPath, ...sources } = JSON.parse(readFileSync("data/sources.json", "utf8"));
  const sheets = Object.entries(sources).map(([id, path]) => [id, render(path)]);
  return { ...Object.fromEntries(sheets), quotes: parseQuotes(readFileSync(quotesPath, "utf8")) };
};
