const { validate, isValidEmail } = require('../utils/validate');

/** Validate đăng nhập */
exports.validateLogin = (req, res, next) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({
      success: false,
      message: 'Vui lòng nhập tên đăng nhập và mật khẩu',
    });
  }
  return next();
};

/** Validate đăng ký tài khoản mới */
exports.validateRegister = (req, res, next) => {
  const { username, password, fullName, email, role } = req.body;
  if (!username || !password || !fullName) {
    return res.status(400).json({
      success: false,
      message: 'Vui lòng điền username, mật khẩu và họ tên',
    });
  }
  if (String(password).length < 6) {
    return res.status(400).json({
      success: false,
      message: 'Mật khẩu phải có ít nhất 6 ký tự',
    });
  }
  if (email && !isValidEmail(email)) {
    return res.status(400).json({ success: false, message: 'Email không hợp lệ' });
  }
  if (role && !['admin', 'staff'].includes(role)) {
    return res.status(400).json({ success: false, message: 'Role không hợp lệ' });
  }
  return next();
};

module.exports.validate = validate;
