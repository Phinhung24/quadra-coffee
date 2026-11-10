const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { ApiError } = require('./errorHandler');

/** Tạo JWT token */
const signToken = (user) => {
  return jwt.sign(
    { id: user._id, role: user.role, username: user.username },
    process.env.JWT_SECRET || 'quadra_secret_dev',
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

/** Middleware xác thực JWT */
const protect = async (req, res, next) => {
  let token;
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer')) {
    token = header.split(' ')[1];
  } else if (req.query.token) {
    token = req.query.token;
  }

  if (!token) {
    return next(new ApiError(401, 'Chưa đăng nhập, vui lòng đăng nhập lại'));
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'quadra_secret_dev');
    const user = await User.findById(decoded.id);
    if (!user) return next(new ApiError(401, 'Tài khoản không tồn tại'));
    if (!user.isActive) return next(new ApiError(403, 'Tài khoản đã bị khoá'));
    req.user = user;
    return next();
  } catch (err) {
    return next(new ApiError(401, 'Token không hợp lệ hoặc đã hết hạn'));
  }
};

/** Middleware phân quyền theo role */
const authorize = (...roles) => (req, res, next) => {
  if (!req.user) return next(new ApiError(401, 'Chưa đăng nhập'));
  if (!roles.includes(req.user.role)) {
    return next(new ApiError(403, 'Bạn không có quyền thực hiện thao tác này'));
  }
  return next();
};

module.exports = { protect, authorize, signToken };
