const express = require('express');
const authController = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

router.post('/login', validate.validateLogin, authController.login);
router.get('/me', protect, authController.me);
router.put('/password', protect, authController.changePassword);
router.put('/profile', protect, authController.updateProfile);

module.exports = router;
