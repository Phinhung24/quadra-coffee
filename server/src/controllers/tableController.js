const Table = require('../models/Table');
const Order = require('../models/Order');
const asyncHandler = require('../middleware/asyncHandler');
const { ApiError } = require('../middleware/errorHandler');
const { matches } = require('../utils/text');

/** GET /api/tables */
exports.list = asyncHandler(async (req, res) => {
  const { search, area } = req.query;
  let tables = await Table.find().sort({ area: 1, name: 1 });

  if (search) {
    const kw = String(search).trim();
    tables = tables.filter((t) => matches(t.name, kw) || matches(t.area, kw));
  }
  if (area && area !== 'all') {
    tables = tables.filter((t) => t.area === area);
  }

  // Gắn đơn đang hoạt động cho từng bàn
  const activeOrders = await Order.find({ status: { $ne: 'cancelled' } }).select('table tableName total type createdAt');
  const map = new Map();
  activeOrders.forEach((o) => {
    if (o.table) map.set(String(o.table), o);
  });

  const data = tables.map((t) => ({
    ...t.toObject(),
    activeOrder: map.get(String(t._id)) || null,
  }));

  res.status(200).json({ success: true, count: data.length, data });
});

/** POST /api/tables */
exports.create = asyncHandler(async (req, res) => {
  const { name, area, capacity, x, y, shape } = req.body;
  if (!name) throw new ApiError(400, 'Tên bàn là bắt buộc');
  const exists = await Table.findOne({ name });
  if (exists) throw new ApiError(409, 'Tên bàn đã tồn tại');

  const table = await Table.create({
    name,
    area: area || 'Khu vực chính',
    capacity: capacity || 2,
    x: x || 0,
    y: y || 0,
    shape: shape || 'square',
  });
  res.status(201).json({ success: true, data: table });
});

/** PUT /api/tables/:id */
exports.update = asyncHandler(async (req, res) => {
  const table = await Table.findById(req.params.id);
  if (!table) throw new ApiError(404, 'Không tìm thấy bàn');
  ['name', 'area', 'capacity', 'status', 'x', 'y', 'shape', 'isActive'].forEach((f) => {
    if (req.body[f] !== undefined) table[f] = req.body[f];
  });
  await table.save();
  res.status(200).json({ success: true, data: table });
});

/** DELETE /api/tables/:id */
exports.remove = asyncHandler(async (req, res) => {
  const table = await Table.findById(req.params.id);
  if (!table) throw new ApiError(404, 'Không tìm thấy bàn');
  const active = await Order.countDocuments({ table: table._id, status: { $ne: 'cancelled' } });
  if (active > 0) throw new ApiError(400, 'Bàn đang có đơn, không thể xoá');
  await table.deleteOne();
  res.status(200).json({ success: true, message: 'Đã xoá bàn' });
});
