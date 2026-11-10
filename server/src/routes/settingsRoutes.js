const express = require('express');
const settingsController = require('../controllers/settingsController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.get('/', settingsController.get);
router.put('/', authorize('admin'), settingsController.update);
router.post('/vietqr/qr', settingsController.generateQR);

module.exports = router;
