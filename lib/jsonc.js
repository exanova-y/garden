// Parses JSON that may hold // and /* */ comments and trailing commas, so a
// graphic in data/positions.json can be taken off the desk by commenting out
// its line instead of deleting it. Strings are matched first and kept whole,
// so a "//" inside a string (a URL, say) is not read as a comment.
const STRING = /"(?:\\.|[^"\\])*"/.source;
const COMMENT = /\/\/[^\n]*|\/\*[\s\S]*?\*\//.source;
const TRAILING_COMMA = /,(?=\s*[}\]])/.source;

module.exports = function parseJsonc(text) {
  const stripComments = text.replace(new RegExp(`(${STRING})|${COMMENT}`, "g"), (_, string) => string ?? "");
  // Commenting out the last entry of an object leaves a comma before "}".
  const stripCommas = stripComments.replace(new RegExp(`(${STRING})|${TRAILING_COMMA}`, "g"), (_, string) => string ?? "");
  return JSON.parse(stripCommas);
};
