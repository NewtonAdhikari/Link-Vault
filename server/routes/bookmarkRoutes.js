// server/routes/bookmarkRoutes.js
const router = require('express').Router();
const controller = require('../controllers/bookmarkController');
const { validateBookmark, validateObjectId } = require('../middleware/validate');

router.route('/').get(controller.getBookmarks).post(validateBookmark, controller.createBookmark);

// /stats must be declared BEFORE /:id, otherwise "stats" would be treated as an ID
router.get('/stats', controller.getBookmarkStats);

router
  .route('/:id')
  .all(validateObjectId)
  .get(controller.getBookmark)
  .put(validateBookmark, controller.updateBookmark)
  .delete(controller.deleteBookmark);

router.patch('/:id/favorite', validateObjectId, controller.toggleFavorite);

module.exports = router;
