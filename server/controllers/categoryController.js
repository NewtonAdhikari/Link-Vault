// server/controllers/categoryController.js
const Category = require('../models/Category');
const Bookmark = require('../models/Bookmark');
const asyncHandler = require('../middleware/asyncHandler');

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// GET /api/categories — includes a live bookmark count per category
exports.getCategories = asyncHandler(async (req, res) => {
  const categories = await Category.find().sort({ name: 1 }).lean();
  const counts = await Bookmark.aggregate([
    { $group: { _id: '$category', count: { $sum: 1 } } },
  ]);
  const countMap = Object.fromEntries(counts.map((row) => [row._id, row.count]));

  const data = categories.map((category) => ({
    ...category,
    bookmarkCount: countMap[category.name] || 0,
  }));

  res.json({ success: true, count: data.length, data });
});

// POST /api/categories  body: { name }
exports.createCategory = asyncHandler(async (req, res) => {
  const name = (req.body.name || '').trim();

  if (!name) {
    return res.status(400).json({ success: false, message: 'Category name is required' });
  }
  if (name.length > 40) {
    return res
      .status(400)
      .json({ success: false, message: 'Category name must be 40 characters or fewer' });
  }

  // Case-insensitive duplicate check: "Work" and "work" are the same category
  const existing = await Category.findOne({ name: new RegExp(`^${escapeRegex(name)}$`, 'i') });
  if (existing) {
    return res
      .status(409)
      .json({ success: false, message: `Category "${existing.name}" already exists` });
  }

  const category = await Category.create({ name });
  res.status(201).json({
    success: true,
    data: { ...category.toObject(), bookmarkCount: 0 },
  });
});

// DELETE /api/categories/:id — bookmarks in this category fall back to "General"
exports.deleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findByIdAndDelete(req.params.id);
  if (!category) {
    return res.status(404).json({ success: false, message: 'Category not found' });
  }

  const result = await Bookmark.updateMany(
    { category: category.name },
    { $set: { category: 'General' } }
  );

  res.json({
    success: true,
    message: `Category deleted. ${result.modifiedCount} bookmark(s) moved to "General".`,
    data: { id: category._id },
  });
});
