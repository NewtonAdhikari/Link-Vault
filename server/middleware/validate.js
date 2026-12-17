// server/middleware/validate.js — request validation helpers
const mongoose = require('mongoose');

// Validates the bookmark payload for POST /api/bookmarks and
// PUT /api/bookmarks/:id. Collects every problem and returns one clear 400.
const validateBookmark = (req, res, next) => {
  const errors = {};
  const { title, url, description, category, tags, isFavorite } = req.body || {};

  if (typeof title !== 'string' || !title.trim()) {
    errors.title = 'Title is required';
  } else if (title.trim().length > 120) {
    errors.title = 'Title must be 120 characters or fewer';
  }

  if (typeof url !== 'string' || !url.trim()) {
    errors.url = 'URL is required';
  } else {
    try {
      const parsed = new URL(url.trim());
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        errors.url = 'URL must start with http:// or https://';
      }
    } catch {
      errors.url = 'Enter a valid URL, for example https://example.com';
    }
  }

  if (description !== undefined && description !== null && typeof description !== 'string') {
    errors.description = 'Description must be text';
  } else if (description && description.length > 500) {
    errors.description = 'Description must be 500 characters or fewer';
  }

  if (category !== undefined && category !== null && typeof category !== 'string') {
    errors.category = 'Category must be text';
  } else if (category && category.trim().length > 40) {
    errors.category = 'Category must be 40 characters or fewer';
  }

  if (tags !== undefined && tags !== null && !Array.isArray(tags)) {
    errors.tags = 'Tags must be an array of strings';
  } else if (Array.isArray(tags)) {
    if (tags.length > 10) {
      errors.tags = 'Maximum 10 tags per bookmark';
    } else if (tags.some((tag) => typeof tag !== 'string')) {
      errors.tags = 'Tags must be strings';
    }
  }

  if (isFavorite !== undefined && typeof isFavorite !== 'boolean') {
    errors.isFavorite = 'isFavorite must be true or false';
  }

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ success: false, message: 'Validation failed', errors });
  }
  next();
};

// Validates the category payload for POST /api/categories and
// PUT /api/categories/:id — the category counterpart of validateBookmark.
const validateCategory = (req, res, next) => {
  const errors = {};
  const { name } = req.body || {};

  if (typeof name !== 'string' || !name.trim()) {
    errors.name = 'Category name is required';
  } else if (name.trim().length > 40) {
    errors.name = 'Category name must be 40 characters or fewer';
  }

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ success: false, message: 'Validation failed', errors });
  }
  next();
};

// Rejects malformed MongoDB ObjectIDs in :id with a clear 400 message
// instead of an unfriendly CastError.
const validateObjectId = (req, res, next) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res
      .status(400)
      .json({ success: false, message: `'${req.params.id}' is not a valid MongoDB ID` });
  }
  next();
};

module.exports = { validateBookmark, validateCategory, validateObjectId };
