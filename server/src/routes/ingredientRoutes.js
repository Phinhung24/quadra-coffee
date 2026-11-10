const express = require('express');
const ingredientController = require('../controllers/ingredientController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.get('/', ingredientController.list);
router.get('/alerts/low-stock', ingredientController.lowStock);
router.post('/', authorize('admin'), ingredientController.create);
router.put('/:id', authorize('admin'), ingredientController.update);
router.post('/:id/adjust', authorize('admin'), ingredientController.adjust);
router.delete('/:id', authorize('admin'), ingredientController.remove);

module.exports = router;
