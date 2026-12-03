const mongoose = require('mongoose');

const settingsSchema = new mongoose.Schema(
  {
    shopName: { type: String, default: 'QUADRA Coffee' },
    tagline: { type: String, default: 'Cà phê & Trà sữa chất lượng' },
    address: { type: String, default: '36 Hoàng Quốc Việt, Nghĩa Đô, Hà Nội' },
    phone: { type: String, default: '0909 000 555' },
    email: { type: String, default: '' },
    taxRate: { type: Number, default: 0 }, // %
    defaultDiscount: { type: Number, default: 0 },
    bank: {
      bankName: { type: String, default: '' },
      accountNumber: { type: String, default: '' },
      accountName: { type: String, default: '' },
    },
    vietqr: {
      enabled: { type: Boolean, default: true },
      bankCode: { type: String, default: '970422' }, // MB Bank (VietQR / NAPAS code)
      accountNumber: { type: String, default: '' },
      accountName: { type: String, default: 'QUADRA COFFEE' },
    },
    theme: { type: String, default: 'light' },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Settings', settingsSchema);
