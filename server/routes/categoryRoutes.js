// server/routes/categoryRoutes.js
const router = require('express').Router();
const controller = require('../controllers/categoryController');
const { validateObjectId } = require('../middleware/validate');

router.route('/').get(controller.getCategories).post(controller.createCategory);
router.delete('/:id', validateObjectId, controller.deleteCategory);

module.exports = router;
