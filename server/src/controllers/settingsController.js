const Settings = require('../models/Settings');
const asyncHandler = require('../middleware/asyncHandler');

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
