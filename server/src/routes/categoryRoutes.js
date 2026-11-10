const express = require('express');
const categoryController = require('../controllers/categoryController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.get('/', categoryController.list);
router.post('/', authorize('admin'), categoryController.create);
router.put('/:id', authorize('admin'), categoryController.update);
router.delete('/:id', authorize('admin'), categoryController.remove);

module.exports = router;
