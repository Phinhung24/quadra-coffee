const Category = require('../models/Category');
const asyncHandler = require('../middleware/asyncHandler');
const { ApiError } = require('../middleware/errorHandler');

/** GET /api/categories */
exports.list = asyncHandler(async (req, res) => {
  const categories = await Category.find().sort({ sortOrder: 1, name: 1 });
  res.status(200).json({ success: true, count: categories.length, data: categories });
});

/** POST /api/categories */
exports.create = asyncHandler(async (req, res) => {
  const { name, description, icon, color, sortOrder } = req.body;
  if (!name) throw new ApiError(400, 'Tên nhóm là bắt buộc');
  const exists = await Category.findOne({ name });
  if (exists) throw new ApiError(409, 'Nhóm món đã tồn tại');

  const category = await Category.create({
    name,
    description: description || '',
    icon: icon || '☕',
    color: color || '#F4A7BB',
    sortOrder: sortOrder || 0,
  });
  res.status(201).json({ success: true, data: category });
});

/** PUT /api/categories/:id */
exports.update = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) throw new ApiError(404, 'Không tìm thấy nhóm món');
  ['name', 'description', 'icon', 'color', 'isActive', 'sortOrder'].forEach((f) => {
    if (req.body[f] !== undefined) category[f] = req.body[f];
  });
  await category.save();
  res.status(200).json({ success: true, data: category });
});

/** DELETE /api/categories/:id */
exports.remove = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) throw new ApiError(404, 'Không tìm thấy nhóm món');
  await category.deleteOne();
  res.status(200).json({ success: true, message: 'Đã xoá nhóm món' });
});
