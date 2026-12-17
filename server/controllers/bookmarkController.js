// server/controllers/bookmarkController.js
const Bookmark = require('../models/Bookmark');
const Category = require('../models/Category');
const asyncHandler = require('../middleware/asyncHandler');
const { escapeRegex } = require('../utils/helpers');

// Case-insensitive URL duplicate check, so "https://GitHub.com" counts as the
// same bookmark as "https://github.com". excludeId skips the bookmark that is
// currently being edited.
const findUrlDuplicate = (url, excludeId) =>
  Bookmark.findOne({
    url: new RegExp(`^${escapeRegex(url)}$`, 'i'),
    ...(excludeId ? { _id: { $ne: excludeId } } : {}),
  });

// GET /api/bookmarks?search=&category=&favorite=
exports.getBookmarks = asyncHandler(async (req, res) => {
  const { search, category, favorite } = req.query;
  const filter = {};

  if (search && search.trim()) {
    const rx = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ title: rx }, { url: rx }]; // search by title or URL
  }

  if (category && category !== 'all') {
    filter.category = new RegExp(`^${escapeRegex(category.trim())}$`, 'i');
  }

  if (favorite === 'true') filter.isFavorite = true;
  if (favorite === 'false') filter.isFavorite = false;

  const bookmarks = await Bookmark.find(filter).sort({ createdAt: -1 });
  res.json({ success: true, count: bookmarks.length, data: bookmarks });
});

// GET /api/bookmarks/:id
exports.getBookmark = asyncHandler(async (req, res) => {
  const bookmark = await Bookmark.findById(req.params.id);
  if (!bookmark) {
    return res.status(404).json({ success: false, message: 'Bookmark not found' });
  }
  res.json({ success: true, data: bookmark });
});

// POST /api/bookmarks
exports.createBookmark = asyncHandler(async (req, res) => {
  const { title, url, description, category, tags, isFavorite } = req.body;

  // Friendly duplicate handling: the same URL cannot be saved twice
  const duplicate = await findUrlDuplicate(url.trim());
  if (duplicate) {
    return res
      .status(409)
      .json({ success: false, message: 'A bookmark with this URL already exists' });
  }

  const bookmark = await Bookmark.create({
    title: title.trim(),
    url: url.trim(),
    description: (description || '').trim(),
    category: (category || 'General').trim() || 'General',
    tags: Array.isArray(tags) ? tags.map((tag) => tag.trim()).filter(Boolean) : [],
    isFavorite: Boolean(isFavorite),
  });

  res.status(201).json({ success: true, data: bookmark });
});

// PUT /api/bookmarks/:id
exports.updateBookmark = asyncHandler(async (req, res) => {
  const bookmark = await Bookmark.findById(req.params.id);
  if (!bookmark) {
    return res.status(404).json({ success: false, message: 'Bookmark not found' });
  }

  const { title, url, description, category, tags, isFavorite } = req.body;

  // If the URL changes, make sure no OTHER bookmark already uses it
  if (url && url.trim() !== bookmark.url) {
    const duplicate = await findUrlDuplicate(url.trim(), bookmark._id);
    if (duplicate) {
      return res
        .status(409)
        .json({ success: false, message: 'Another bookmark already uses this URL' });
    }
  }

  if (title !== undefined) bookmark.title = title.trim();
  if (url !== undefined) bookmark.url = url.trim();
  if (description !== undefined) bookmark.description = description.trim();
  if (category !== undefined) bookmark.category = category.trim() || 'General';
  if (tags !== undefined) {
    bookmark.tags = Array.isArray(tags) ? tags.map((tag) => tag.trim()).filter(Boolean) : [];
  }
  if (isFavorite !== undefined) bookmark.isFavorite = Boolean(isFavorite);

  // save() runs full schema validation and bumps updatedAt automatically
  const updated = await bookmark.save();
  res.json({ success: true, data: updated });
});

// DELETE /api/bookmarks/:id
exports.deleteBookmark = asyncHandler(async (req, res) => {
  const bookmark = await Bookmark.findByIdAndDelete(req.params.id);
  if (!bookmark) {
    return res.status(404).json({ success: false, message: 'Bookmark not found' });
  }
  res.json({
    success: true,
    message: 'Bookmark deleted successfully',
    data: { id: bookmark._id },
  });
});

// PATCH /api/bookmarks/:id/favorite — toggles isFavorite on/off
exports.toggleFavorite = asyncHandler(async (req, res) => {
  const bookmark = await Bookmark.findById(req.params.id);
  if (!bookmark) {
    return res.status(404).json({ success: false, message: 'Bookmark not found' });
  }

  bookmark.isFavorite = !bookmark.isFavorite;
  const updated = await bookmark.save();
  res.json({
    success: true,
    message: updated.isFavorite ? 'Added to favorites' : 'Removed from favorites',
    data: updated,
  });
});

// GET /api/bookmarks/stats — dashboard numbers + recent bookmarks
exports.getBookmarkStats = asyncHandler(async (req, res) => {
  const [totalBookmarks, totalFavorites, totalCategories, recentBookmarks] = await Promise.all([
    Bookmark.countDocuments({}),
    Bookmark.countDocuments({ isFavorite: true }),
    Category.countDocuments({}),
    Bookmark.find().sort({ createdAt: -1 }).limit(5),
  ]);

  res.json({
    success: true,
    data: { totalBookmarks, totalFavorites, totalCategories, recentBookmarks },
  });
});
