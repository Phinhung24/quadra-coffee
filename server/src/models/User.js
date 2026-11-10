const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    username: { type: String, required: [true, 'Username là bắt buộc'], unique: true, trim: true },
    password: { type: String, required: [true, 'Mật khẩu là bắt buộc'], select: false },
    fullName: { type: String, required: [true, 'Họ tên là bắt buộc'], trim: true },
    email: { type: String, trim: true, lowercase: true },
    phone: { type: String, trim: true },
    role: {
      type: String,
      enum: ['admin', 'staff'],
      default: 'staff',
    },
    isActive: { type: Boolean, default: true },
    avatar: { type: String, default: '' },
    lastLoginAt: { type: Date },
  },
  { timestamps: true }
);

// Hash mật khẩu trước khi lưu
userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  return next();
});

// So sánh mật khẩu
userSchema.methods.matchPassword = function matchPassword(entered) {
  return bcrypt.compare(entered, this.password);
};

userSchema.methods.toPublic = function toPublic() {
  return {
    _id: this._id,
    username: this.username,
    fullName: this.fullName,
    email: this.email,
    phone: this.phone,
    role: this.role,
    isActive: this.isActive,
    avatar: this.avatar,
    lastLoginAt: this.lastLoginAt,
    createdAt: this.createdAt,
  };
};

module.exports = mongoose.model('User', userSchema);
