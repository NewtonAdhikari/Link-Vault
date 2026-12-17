// server/routes/categoryRoutes.js
const router = require('express').Router();
const controller = require('../controllers/categoryController');
const { validateObjectId, validateCategory } = require('../middleware/validate');
const { writeLimiter } = require('../middleware/rateLimiter');

router
  .route('/')
  .get(controller.getCategories)
  .post(writeLimiter, validateCategory, controller.createCategory);

router.put('/:id', validateObjectId, validateCategory, writeLimiter, controller.updateCategory);
router.delete('/:id', validateObjectId, writeLimiter, controller.deleteCategory);

module.exports = router;
