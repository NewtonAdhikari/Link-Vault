// server/utils/helpers.js — small helpers shared across controllers
// (previously duplicated in bookmarkController.js and categoryController.js)

// Escape user text so it is matched literally inside a RegExp (e.g. "a+b")
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

module.exports = { escapeRegex };
