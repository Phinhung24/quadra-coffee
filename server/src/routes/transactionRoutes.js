const express = require('express');
const statsController = require('../controllers/statsController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect, authorize('admin'));

router.get('/', statsController.listTransactions);
router.post('/', statsController.createTransaction);
router.delete('/:id', statsController.deleteTransaction);

module.exports = router;
