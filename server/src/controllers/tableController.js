const Table = require('../models/Table');
const Order = require('../models/Order');
const asyncHandler = require('../middleware/asyncHandler');
const { ApiError } = require('../middleware/errorHandler');
const { matches } = require('../utils/text');
const { computeTableStatus } = require('../utils/tableStatus');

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
  // (ưu tiên đơn CHỜ thanh toán vì đó là hoá đơn cần chốt)
  const activeOrders = await Order.find({ status: { $ne: 'cancelled' } }).select('table tableName total type status paidAt createdAt');
  const map = new Map();
  activeOrders.forEach((o) => {
    if (!o.table) return;
    const key = String(o.table);
    const current = map.get(key);
    if (!current) {
      map.set(key, o);
      return;
    }
    // Đơn chờ thanh toán luôn được ưu tiên
    if (o.status === 'pending' && current.status !== 'pending') {
      map.set(key, o);
    } else if (o.status === current.status) {
      // Cùng trạng thái -> lấy đơn mới nhất
      if (new Date(o.createdAt) > new Date(current.createdAt)) map.set(key, o);
    }
  });

  // Gom thông tin đơn theo bàn để tính trạng thái
  const pendingTables = new Set();
  const latestPaidAt = new Map();
  activeOrders.forEach((o) => {
    if (!o.table) return;
    const key = String(o.table);
    if (o.status === 'pending') {
      pendingTables.add(key);
    } else if (o.status === 'paid' && o.paidAt) {
      const ts = new Date(o.paidAt).getTime();
      if (!latestPaidAt.has(key) || ts > latestPaidAt.get(key)) {
        latestPaidAt.set(key, ts);
      }
    }
  });

  // Đồng bộ trạng thái bàn theo đơn thực tế:
  // - còn đơn chờ thanh toán        -> 'occupied' (Có khách)
  // - đã thanh toán, khách chưa rời -> 'occupied' (Có khách)
  // - khách đã rời, chưa dọn        -> 'dirty'    (Cần dọn)
  // - đã dọn xong                   -> 'available'(Trống)
  const data = tables.map((t) => {
    const key = String(t._id);
    const status = computeTableStatus({
      hasPendingOrder: pendingTables.has(key),
      lastPaidAt: latestPaidAt.get(key),
      guestLeftAt: t.guestLeftAt,
      cleanedAt: t.cleanedAt,
    });
    return {
      ...t.toObject(),
      status,
      activeOrder: map.get(key) || null,
    };
  });

  // Lưu lại trạng thái đã đồng bộ để sơ đồ bàn khớp với dữ liệu
  await Promise.all(
    tables
      .filter((t, i) => data[i].status !== t.status)
      .map((t, i) => Table.updateOne({ _id: t._id }, { $set: { status: data[i].status } }))
  );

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

  // Ghi mốc thời gian theo thao tác của nhân viên:
  // - đánh dấu 'dirty'    -> xác nhận khách đã rời bàn, cần dọn
  // - đánh dấu 'available'-> xác nhận đã dọn xong (giữ mốc guestLeftAt)
  // - đánh dấu 'occupied' -> khách đang ngồi, bàn chưa cần dọn
  if (req.body.status === 'dirty') {
    table.guestLeftAt = new Date();
    table.cleanedAt = null;
  } else if (req.body.status === 'available') {
    table.cleanedAt = new Date();
  } else if (req.body.status === 'occupied') {
    table.guestLeftAt = null;
    table.cleanedAt = null;
  }

  await table.save();
  res.status(200).json({ success: true, data: table });
});

/**
 * PATCH /api/tables/:id/status - đổi trạng thái bàn (mọi user đã đăng nhập)
 *
 * Dùng cho vòng đời bàn:
 *  - 'occupied'  : khách đang ngồi tại bàn
 *  - 'dirty'     : khách đã rời bàn, cần dọn
 *  - 'available' : đã dọn xong, bàn trống
 */
exports.updateStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!['available', 'occupied', 'reserved', 'dirty'].includes(status)) {
    throw new ApiError(400, 'Trạng thái bàn không hợp lệ');
  }

  const table = await Table.findById(req.params.id);
  if (!table) throw new ApiError(404, 'Không tìm thấy bàn');

  // Không cho đánh dấu 'Trống' khi bàn vẫn còn đơn chờ thanh toán
  if (status === 'available') {
    const pending = await Order.exists({
      table: table._id,
      type: 'dine-in',
      status: 'pending',
    });
    if (pending) {
      throw new ApiError(400, 'Bàn vẫn còn đơn chờ thanh toán, hãy thanh toán hoặc huỷ đơn trước');
    }
  }

  table.status = status;

  // Ghi mốc thời gian theo thao tác của nhân viên
  if (status === 'dirty') {
    // Khách đã rời bàn -> cần dọn
    table.guestLeftAt = new Date();
    table.cleanedAt = null;
  } else if (status === 'available') {
    // Đã dọn xong - GIỮ guestLeftAt để biết mốc khách rời bàn lần cuối
    table.cleanedAt = new Date();
  } else if (status === 'occupied') {
    // Khách đang ngồi -> chưa rời bàn
    table.guestLeftAt = null;
    table.cleanedAt = null;
  }

  await table.save();
  res.status(200).json({ success: true, message: 'Đã cập nhật trạng thái bàn', data: table });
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
