const User = require('../models/User');
const asyncHandler = require('../middleware/asyncHandler');
const { signToken } = require('../middleware/auth');
const { ApiError } = require('../middleware/errorHandler');

/** POST /api/auth/login */
exports.login = asyncHandler(async (req, res) => {
  const { username, password } = req.body;
  const user = await User.findOne({ username }).select('+password');

  if (!user || !(await user.matchPassword(password))) {
    throw new ApiError(401, 'Sai tên đăng nhập hoặc mật khẩu');
  }
  if (!user.isActive) {
    throw new ApiError(403, 'Tài khoản đã bị khoá, liên hệ quản trị viên');
  }

  user.lastLoginAt = new Date();
  await user.save({ validateBeforeSave: false });

  res.status(200).json({
    success: true,
    token: signToken(user),
    user: user.toPublic(),
  });
});

/** GET /api/auth/me */
exports.me = asyncHandler(async (req, res) => {
  res.status(200).json({ success: true, user: req.user.toPublic() });
});

/** PUT /api/auth/password - đổi mật khẩu của chính mình */
exports.changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) {
    throw new ApiError(400, 'Vui lòng nhập mật khẩu hiện tại và mật khẩu mới');
  }
  if (String(newPassword).length < 6) {
    throw new ApiError(400, 'Mật khẩu mới phải có ít nhất 6 ký tự');
  }

  const user = await User.findById(req.user._id).select('+password');
  const ok = await user.matchPassword(currentPassword);
  if (!ok) throw new ApiError(400, 'Mật khẩu hiện tại không đúng');

  user.password = newPassword;
  await user.save();

  res.status(200).json({ success: true, message: 'Đổi mật khẩu thành công' });
});

/** PUT /api/auth/profile */
exports.updateProfile = asyncHandler(async (req, res) => {
  const { fullName, email, phone, avatar } = req.body;
  const user = await User.findById(req.user._id);
  if (fullName !== undefined) user.fullName = fullName;
  if (email !== undefined) user.email = email;
  if (phone !== undefined) user.phone = phone;
  if (avatar !== undefined) user.avatar = avatar;
  await user.save();
  res.status(200).json({ success: true, user: user.toPublic() });
});
