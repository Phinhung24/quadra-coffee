const express = require('express');
const tableController = require('../controllers/tableController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.get('/', tableController.list);
router.post('/', authorize('admin'), tableController.create);
router.put('/:id', authorize('admin'), tableController.update);
router.patch('/:id/status', tableController.updateStatus);
router.delete('/:id', authorize('admin'), tableController.remove);

module.exports = router;
