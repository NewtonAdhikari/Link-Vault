// server/models/Bookmark.js
const mongoose = require('mongoose');

// A URL is valid when it parses and uses http:// or https://
const isValidUrl = (value) => {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

const bookmarkSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Bookmark title is required'],
      trim: true,
      maxlength: [120, 'Title must be 120 characters or fewer'],
    },
    url: {
      type: String,
      required: [true, 'Bookmark URL is required'],
      trim: true,
      maxlength: [2048, 'URL must be 2048 characters or fewer'],
      validate: {
        validator: isValidUrl,
        message: (props) =>
          `"${props.value}" is not a valid URL (must start with http:// or https://)`,
      },
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: [500, 'Description must be 500 characters or fewer'],
    },
    category: {
      type: String,
      trim: true,
      default: 'General',
      // Matches the 40-char limit that validateBookmark enforces at the API
      // layer, so direct model writes get the same rule.
      maxlength: [40, 'Category must be 40 characters or fewer'],
    },
    tags: [{ type: String, trim: true }],
    isFavorite: {
      type: Boolean,
      default: false,
    },
  },
  // timestamps: true lets Mongoose manage createdAt and updatedAt automatically
  { timestamps: true }
);

// Speed up the common filters (category filter and favorites filter)
bookmarkSchema.index({ category: 1 });
bookmarkSchema.index({ isFavorite: 1 });

module.exports = mongoose.model('Bookmark', bookmarkSchema);
