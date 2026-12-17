// server/routes/bookmarkRoutes.js
const router = require('express').Router();
const controller = require('../controllers/bookmarkController');
const { validateBookmark, validateObjectId } = require('../middleware/validate');
const { writeLimiter } = require('../middleware/rateLimiter');

router
  .route('/')
  .get(controller.getBookmarks)
  .post(writeLimiter, validateBookmark, controller.createBookmark);

// /stats must be declared BEFORE /:id, otherwise "stats" would be treated as an ID
router.get('/stats', controller.getBookmarkStats);

router
  .route('/:id')
  .all(validateObjectId)
  .get(controller.getBookmark)
  .put(writeLimiter, validateBookmark, controller.updateBookmark)
  .delete(writeLimiter, controller.deleteBookmark);

router.patch('/:id/favorite', writeLimiter, validateObjectId, controller.toggleFavorite);

module.exports = router;
