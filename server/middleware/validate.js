// server/middleware/validate.js — request validation helpers
const mongoose = require('mongoose');

// Documented API rule: an explicit JSON `null` for an OPTIONAL field
// (description, category, tags, isFavorite) carries no value and is treated
// exactly like an omitted field — it keeps defaults on create and preserves
// the stored value on update. Required fields (title, url) reject null below,
// and genuinely wrong types (numbers, objects, non-arrays) still return
// validation errors.
const optional = (value) => (value === null ? undefined : value);

// Validates the bookmark payload for POST /api/bookmarks and
// PUT /api/bookmarks/:id. Collects every problem and returns one clear 400.
//
// POST requires title and url. PUT supports partial updates: title and url
// may be omitted so only the sent fields change — but any field that IS
// present must still be valid, so the same rules apply on both methods.
const validateBookmark = (req, res, next) => {
  const errors = {};
  const body = req.body || {};
  const isUpdate = req.method === 'PUT';
  const { title, url } = body;
  const description = optional(body.description);
  const category = optional(body.category);
  const tags = optional(body.tags);
  const isFavorite = optional(body.isFavorite);

  if (title !== undefined) {
    if (typeof title !== 'string' || !title.trim()) {
      errors.title = 'Title is required';
    } else if (title.trim().length > 120) {
      errors.title = 'Title must be 120 characters or fewer';
    }
  } else if (!isUpdate) {
    errors.title = 'Title is required';
  }

  if (url !== undefined) {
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
  } else if (!isUpdate) {
    errors.url = 'URL is required';
  }

  // Length is measured on the trimmed value so the API and the schema
  // (which trims before validating) agree on the same limit.
  if (description !== undefined && typeof description !== 'string') {
    errors.description = 'Description must be text';
  } else if (description !== undefined && description.trim().length > 500) {
    errors.description = 'Description must be 500 characters or fewer';
  }

  if (category !== undefined && typeof category !== 'string') {
    errors.category = 'Category must be text';
  } else if (category !== undefined && category.trim().length > 40) {
    errors.category = 'Category must be 40 characters or fewer';
  }

  if (tags !== undefined && !Array.isArray(tags)) {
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

  // Hand the controller a normalized body: explicit nulls on optional fields
  // are gone (they mean "not provided"), so controller code can safely trim
  // strings and never sees a raw null.
  req.body = { ...body, description, category, tags, isFavorite };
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
