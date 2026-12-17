// server/utils/helpers.js — small helpers shared across controllers
// (previously duplicated in bookmarkController.js and categoryController.js)

// Escape user text so it is matched literally inside a RegExp (e.g. "a+b")
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Normalize a tags array from a request body into its stored form:
// - a missing/null field or a non-array becomes [] (the validator has already
//   rejected wrong types with a 400 before the controller runs)
// - every entry is trimmed, entries that end up empty are dropped
// - duplicates are removed case-insensitively ("React" == "react"),
//   keeping the first spelling seen, order preserved
const normalizeTags = (tags) => {
  if (!Array.isArray(tags)) return [];
  const seen = new Set();
  const result = [];
  for (const tag of tags) {
    const trimmed = String(tag).trim();
    const key = trimmed.toLowerCase();
    if (trimmed && !seen.has(key)) {
      seen.add(key);
      result.push(trimmed);
    }
  }
  return result;
};

module.exports = { escapeRegex, normalizeTags };
