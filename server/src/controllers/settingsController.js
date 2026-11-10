const Settings = require('../models/Settings');
const asyncHandler = require('../middleware/asyncHandler');
const { ApiError } = require('../middleware/errorHandler');
const { generateQR } = require('../utils/vietqr');

/** GET /api/settings */
exports.get = asyncHandler(async (req, res) => {
  let settings = await Settings.findOne();
  if (!settings) settings = await Settings.create({});
  res.status(200).json({ success: true, data: settings });
});

/** PUT /api/settings */
exports.update = asyncHandler(async (req, res) => {
  let settings = await Settings.findOne();
  if (!settings) settings = new Settings();

  const fields = [
    'shopName', 'tagline', 'address', 'phone', 'email',
    'taxRate', 'defaultDiscount', 'bank', 'vietqr', 'theme',
  ];
  fields.forEach((f) => {
    if (req.body[f] !== undefined) settings[f] = req.body[f];
  });
  settings.updatedBy = req.user._id;
  await settings.save();

  res.status(200).json({ success: true, message: 'Đã cập nhật cài đặt', data: settings });
});

/**
 * POST /api/settings/vietqr/qr
 * Sinh mã QR VietQR cho đơn hàng đang thanh toán.
 */
exports.generateQR = asyncHandler(async (req, res) => {
  const { amount, addInfo } = req.body;

  const settings = await Settings.findOne();
  if (!settings) throw new ApiError(404, 'Chưa có cài đặt quán');
  if (!settings.vietqr?.enabled) throw new ApiError(400, 'Tính năng VietQR đang tắt');
  if (!settings.vietqr?.accountNumber || !settings.vietqr?.bankCode) {
    throw new ApiError(400, 'Chưa cấu hình số tài khoản / mã ngân hàng VietQR');
  }

  const result = await generateQR({
    accountNo: settings.vietqr.accountNumber,
    acrBank: settings.vietqr.bankCode,
    accountName: settings.vietqr.accountName || settings.shopName,
    amount: Number(amount) || 0,
    addInfo: addInfo || `QUADRA ${new Date().toISOString().slice(0, 10).replace(/-/g, '')}`,
  });

  res.status(200).json({ success: true, data: result });
});
