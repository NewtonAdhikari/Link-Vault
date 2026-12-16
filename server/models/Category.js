// server/models/Category.js
const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Category name is required'],
      trim: true,
      maxlength: [40, 'Category name must be 40 characters or fewer'],
    },
  },
  { timestamps: true }
);

// Guard against exact duplicates at the database level. The controller
// additionally performs a case-insensitive check to return a friendlier 409.
categorySchema.index({ name: 1 }, { unique: true });

module.exports = mongoose.model('Category', categorySchema);
