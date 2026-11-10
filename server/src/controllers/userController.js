const User = require('../models/User');
const asyncHandler = require('../middleware/asyncHandler');
const { ApiError } = require('../middleware/errorHandler');

/** GET /api/users */
exports.listUsers = asyncHandler(async (req, res) => {
  const users = await User.find().sort({ createdAt: -1 });
  res.status(200).json({ success: true, count: users.length, data: users.map((u) => u.toPublic()) });
});

/** POST /api/users */
exports.createUser = asyncHandler(async (req, res) => {
  const { username, password, fullName, email, phone, role, isActive } = req.body;
  const exists = await User.findOne({ username });
  if (exists) throw new ApiError(409, 'Username đã tồn tại');

  const user = await User.create({
    username,
    password,
    fullName,
    email,
    phone,
    role: role || 'staff',
    isActive: isActive !== undefined ? isActive : true,
  });

  res.status(201).json({ success: true, user: user.toPublic() });
});

/** PUT /api/users/:id */
exports.updateUser = asyncHandler(async (req, res) => {
  const { fullName, email, phone, role, isActive, password } = req.body;
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'Không tìm thấy tài khoản');

  if (fullName !== undefined) user.fullName = fullName;
  if (email !== undefined) user.email = email;
  if (phone !== undefined) user.phone = phone;
  if (role !== undefined) {
    if (user.role === 'admin' && role !== 'admin') {
      const adminCount = await User.countDocuments({ role: 'admin', isActive: true });
      if (adminCount <= 1) throw new ApiError(400, 'Phải còn ít nhất 1 tài khoản admin');
    }
    user.role = role;
  }
  if (isActive !== undefined) user.isActive = isActive;
  if (password) {
    if (String(password).length < 6) throw new ApiError(400, 'Mật khẩu phải có ít nhất 6 ký tự');
    user.password = password;
  }

  await user.save();
  res.status(200).json({ success: true, user: user.toPublic() });
});

/** DELETE /api/users/:id */
exports.deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'Không tìm thấy tài khoản');
  if (user.role === 'admin') {
    const adminCount = await User.countDocuments({ role: 'admin', isActive: true });
    if (adminCount <= 1) throw new ApiError(400, 'Không thể xoá tài khoản admin cuối cùng');
  }
  await user.deleteOne();
  res.status(200).json({ success: true, message: 'Đã xoá tài khoản' });
});
