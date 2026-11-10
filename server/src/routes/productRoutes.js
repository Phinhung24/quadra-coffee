const express = require('express');
const productController = require('../controllers/productController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.get('/categories/list', productController.listCategories);
router.get('/', productController.listProducts);
router.get('/:id', productController.getProduct);
router.post('/', authorize('admin'), productController.createProduct);
router.put('/:id', authorize('admin'), productController.updateProduct);
router.patch('/:id/toggle', authorize('admin'), productController.toggleProduct);
router.delete('/:id', authorize('admin'), productController.deleteProduct);

module.exports = router;
