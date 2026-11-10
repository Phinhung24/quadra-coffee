const express = require('express');
const orderController = require('../controllers/orderController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.get('/', orderController.listOrders);
router.post('/', orderController.createOrder);
router.post('/merge', orderController.mergeOrders);
router.get('/:id', orderController.getOrder);
router.put('/:id', orderController.updateOrder);
router.post('/:id/pay', orderController.payOrder);
router.post('/:id/cancel', orderController.cancelOrder);
router.post('/:id/move', orderController.moveTable);
// Chỉ admin được xoá đơn (staff không xoá/sửa đơn bậy bạ)
router.delete('/:id', authorize('admin'), async (req, res) => {
  const Order = require('../models/Order');
  await Order.findByIdAndDelete(req.params.id);
  res.status(200).json({ success: true, message: 'Đã xoá đơn hàng' });
});

module.exports = router;
