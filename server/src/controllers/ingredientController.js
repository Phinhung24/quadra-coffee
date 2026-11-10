const Ingredient = require('../models/Ingredient');
const asyncHandler = require('../middleware/asyncHandler');
const { ApiError } = require('../middleware/errorHandler');
const { matches } = require('../utils/text');

/** GET /api/ingredients?search=&lowStock= */
exports.list = asyncHandler(async (req, res) => {
  const { search, lowStock } = req.query;
  let ingredients = await Ingredient.find().sort({ name: 1 });

  if (search) {
    const kw = String(search).trim();
    ingredients = ingredients.filter(
      (i) => matches(i.name, kw) || matches(i.supplier, kw)
    );
  }
  if (lowStock === 'true') {
    ingredients = ingredients.filter((i) => i.stock <= i.minStock);
  }

  res.status(200).json({ success: true, count: ingredients.length, data: ingredients });
});

/** POST /api/ingredients */
exports.create = asyncHandler(async (req, res) => {
  const { name, unit, stock, minStock, costPrice, supplier, note } = req.body;
  if (!name || !unit) throw new ApiError(400, 'Vui lòng nhập tên và đơn vị nguyên liệu');
  const exists = await Ingredient.findOne({ name });
  if (exists) throw new ApiError(409, 'Nguyên liệu đã tồn tại');

  const ingredient = await Ingredient.create({
    name,
    unit,
    stock: Number(stock || 0),
    minStock: Number(minStock || 0),
    costPrice: Number(costPrice || 0),
    supplier: supplier || '',
    note: note || '',
  });
  res.status(201).json({ success: true, data: ingredient });
});

/** PUT /api/ingredients/:id */
exports.update = asyncHandler(async (req, res) => {
  const ingredient = await Ingredient.findById(req.params.id);
  if (!ingredient) throw new ApiError(404, 'Không tìm thấy nguyên liệu');
  ['name', 'unit', 'stock', 'minStock', 'costPrice', 'supplier', 'note', 'isActive'].forEach((f) => {
    if (req.body[f] !== undefined) ingredient[f] = req.body[f];
  });
  await ingredient.save();
  res.status(200).json({ success: true, data: ingredient });
});

/** POST /api/ingredients/:id/adjust - nhập/xuất kho */
exports.adjust = asyncHandler(async (req, res) => {
  const { type, quantity, reason } = req.body; // in | out
  const qty = Number(quantity || 0);
  if (!['in', 'out'].includes(type)) throw new ApiError(400, 'Type phải là "in" hoặc "out"');
  if (qty <= 0) throw new ApiError(400, 'Số lượng phải lớn hơn 0');

  const ingredient = await Ingredient.findById(req.params.id);
  if (!ingredient) throw new ApiError(404, 'Không tìm thấy nguyên liệu');
  if (type === 'out' && ingredient.stock < qty) {
    throw new ApiError(400, `Tồn kho không đủ (hiện có ${ingredient.stock} ${ingredient.unit})`);
  }

  ingredient.stock = type === 'in' ? ingredient.stock + qty : ingredient.stock - qty;
  await ingredient.save();

  res.status(200).json({
    success: true,
    message: `${type === 'in' ? 'Đã nhập' : 'Đã xuất'} ${qty} ${ingredient.unit}${reason ? ` - ${reason}` : ''}`,
    data: ingredient,
  });
});

/** DELETE /api/ingredients/:id */
exports.remove = asyncHandler(async (req, res) => {
  const ingredient = await Ingredient.findById(req.params.id);
  if (!ingredient) throw new ApiError(404, 'Không tìm thấy nguyên liệu');
  await ingredient.deleteOne();
  res.status(200).json({ success: true, message: 'Đã xoá nguyên liệu' });
});

/** GET /api/ingredients/alerts/low-stock */
exports.lowStock = asyncHandler(async (req, res) => {
  const ingredients = await Ingredient.find().sort({ stock: 1 });
  const low = ingredients.filter((i) => i.stock <= i.minStock);
  res.status(200).json({ success: true, count: low.length, data: low });
});
