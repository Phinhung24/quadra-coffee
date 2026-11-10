const express = require('express');
const statsController = require('../controllers/statsController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.get('/dashboard', statsController.dashboard);
router.get('/revenue', statsController.revenue);
router.get('/top-products', statsController.topProducts);
router.get('/finance', statsController.finance);

module.exports = router;
