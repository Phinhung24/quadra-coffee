const Order = require('../models/Order');
const Product = require('../models/Product');
const Table = require('../models/Table');
const Ingredient = require('../models/Ingredient');
const Transaction = require('../models/Transaction');
const asyncHandler = require('../middleware/asyncHandler');
const { ApiError } = require('../middleware/errorHandler');
const { matches } = require('../utils/text');
const { computeTableStatus } = require('../utils/tableStatus');

/** Tính tổng tiền đơn hàng */
const calcTotal = (items, discount, discountType, shippingFee) => {
  const subtotal = items.reduce((sum, it) => sum + it.total, 0);
  let discountAmount = 0;
  if (discountType === 'percent') {
    discountAmount = Math.round((subtotal * Number(discount || 0)) / 100);
  } else {
    discountAmount = Number(discount || 0);
  }
  if (discountAmount > subtotal) discountAmount = subtotal;
  const total = Math.max(0, subtotal - discountAmount + Number(shippingFee || 0));
  return { subtotal, discountAmount, total };
};

/** Gom lượng nguyên liệu cần trừ theo định lượng khai báo của món */
const calcStockImpact = async (items) => {
  const productIds = items.map((i) => i.product);
  const products = await Product.find({ _id: { $in: productIds } });
  const productMap = new Map(products.map((p) => [String(p._id), p]));

  const impact = new Map();
  for (const item of items) {
    const product = productMap.get(String(item.product));
    if (!product) continue;
    for (const ing of product.ingredients || []) {
      if (!ing.ingredient) continue;
      const key = String(ing.ingredient);
      const used = Number(ing.quantity || 0) * Number(item.quantity || 0);
      impact.set(key, (impact.get(key) || 0) + used);
    }
  }
  return impact;
};

/** Trừ kho khi đơn hoàn tất */
const deductStock = async (items) => {
  const impact = await calcStockImpact(items);
  for (const [ingId, qty] of impact.entries()) {
    await Ingredient.updateOne({ _id: ingId }, { $inc: { stock: -qty } });
  }
};

/** Hoàn trả kho khi huỷ đơn */
const restoreStock = async (items) => {
  const impact = await calcStockImpact(items);
  for (const [ingId, qty] of impact.entries()) {
    await Ingredient.updateOne({ _id: ingId }, { $inc: { stock: qty } });
  }
};

/**
 * Cập nhật trạng thái bàn sau khi đơn thay đổi (tạo / thanh toán / huỷ).
 *
 * Quy ước:
 * - Có đơn chờ thanh toán            -> 'occupied' (Có khách)
 * - Đơn đã thanh toán, khách chưa rời -> 'occupied' (Có khách)
 * - Khách đã rời bàn, chưa dọn        -> 'dirty'    (Cần dọn)
 * - Đã dọn xong                       -> 'available'(Trống)
 *
 * Lưu ý: việc khách rời bàn được nhân viên xác nhận thủ công
 * (đổi trạng thái bàn sang 'Cần dọn'), thanh toán KHÔNG tự dọn bàn.
 */
const syncTableStatus = async (tableId) => {
  if (!tableId) return;
  const table = await Table.findById(tableId);
  if (!table) return;

  const hasPending = await Order.exists({
    table: table._id,
    type: 'dine-in',
    status: 'pending',
  });
  const lastPaid = await Order.findOne({ table: table._id, type: 'dine-in', status: 'paid' })
    .sort({ paidAt: -1 })
    .select('paidAt')
    .lean();

  table.status = computeTableStatus({
    hasPendingOrder: Boolean(hasPending),
    lastPaidAt: lastPaid?.paidAt || null,
    guestLeftAt: table.guestLeftAt,
    cleanedAt: table.cleanedAt,
  });

  await table.save();
};
/** GET /api/orders?status=&type=&from=&to=&search= */
exports.listOrders = asyncHandler(async (req, res) => {
  const { status, type, from, to, search, limit } = req.query;
  const query = {};
  if (status && status !== 'all') query.status = status;
  if (type && type !== 'all') query.type = type;
  if (from || to) {
    query.createdAt = {};
    if (from) query.createdAt.$gte = new Date(from);
    if (to) query.createdAt.$lte = new Date(to);
  }

  let orders = await Order.find(query)
    .populate('table', 'name area status')
    .populate('staff', 'fullName username')
    .sort({ createdAt: -1 })
    .limit(Number(limit) || 200);

  if (search) {
    const kw = String(search).trim();
    orders = orders.filter(
      (o) =>
        matches(o.orderNo, kw) ||
        matches(o.tableName, kw) ||
        matches(o.customer && o.customer.name, kw) ||
        matches(o.customer && o.customer.phone, kw) ||
        o.items.some((it) => matches(it.name, kw))
    );
  }

  res.status(200).json({ success: true, count: orders.length, data: orders });
});

/** GET /api/orders/:id */
exports.getOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id)
    .populate('table')
    .populate('staff', 'fullName username');
  if (!order) throw new ApiError(404, 'Không tìm thấy đơn hàng');
  res.status(200).json({ success: true, data: order });
});

/** POST /api/orders - tạo đơn (POS) */
exports.createOrder = asyncHandler(async (req, res) => {
  const {
    table, type = 'dine-in', items = [], customer = {},
    discount = 0, discountType = 'amount', shippingFee = 0, note = '',
  } = req.body;

  if (!Array.isArray(items) || items.length === 0) {
    throw new ApiError(400, 'Đơn hàng phải có ít nhất 1 món');
  }

  const productIds = items.map((i) => i.product);
  const products = await Product.find({ _id: { $in: productIds } });
  const productMap = new Map(products.map((p) => [String(p._id), p]));

  const orderItems = items.map((item) => {
    const product = productMap.get(String(item.product));
    if (!product) throw new ApiError(400, `Món không tồn tại: ${item.product}`);
    if (!product.isAvailable) throw new ApiError(400, `Món "${product.name}" đang tạm hết hàng`);

    const sizeAdj = product.sizes?.find((s) => s.name === item.size)?.priceAdjust || 0;
    const toppingTotal = (item.toppings || []).reduce((s, t) => s + Number(t.price || 0), 0);
    const unitPrice = Number(product.price) + Number(sizeAdj) + toppingTotal;
    const qty = Number(item.quantity || 1);

    return {
      product: product._id,
      name: product.name,
      image: product.image,
      quantity: qty,
      price: product.price,
      size: item.size || '',
      toppings: item.toppings || [],
      ice: item.ice ?? '100',
      sugar: item.sugar ?? '100',
      note: item.note || '',
      unitPrice,
      total: unitPrice * qty,
    };
  });

  const { subtotal, discountAmount, total } = calcTotal(orderItems, discount, discountType, shippingFee);

  let tableDoc = null;
  if (table && type === 'dine-in') {
    tableDoc = await Table.findById(table);
    if (!tableDoc) throw new ApiError(404, 'Không tìm thấy bàn');
    tableDoc.status = 'occupied';
    tableDoc.guestLeftAt = null; // khách mới ngồi vào -> chưa rời bàn
    tableDoc.cleanedAt = null;
    await tableDoc.save();
  }

  const order = await Order.create({
    table: tableDoc ? tableDoc._id : null,
    tableName: tableDoc ? tableDoc.name : '',
    type,
    items: orderItems,
    customer,
    staff: req.user._id,
    staffName: req.user.fullName,
    status: 'pending',
    subtotal,
    discount: discountAmount,
    discountType,
    shippingFee: Number(shippingFee || 0),
    total,
    note,
  });

  res.status(201).json({ success: true, data: order });
});

/** PUT /api/orders/:id - cập nhật đơn */
exports.updateOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Không tìm thấy đơn hàng');
  if (order.status === 'paid') throw new ApiError(400, 'Đơn đã thanh toán, không thể sửa');

  const { items, discount, discountType, shippingFee, customer, note, table } = req.body;

  if (Array.isArray(items) && items.length > 0) {
    const products = await Product.find({ _id: { $in: items.map((i) => i.product) } });
    const productMap = new Map(products.map((p) => [String(p._id), p]));
    order.items = items.map((item) => {
      const product = productMap.get(String(item.product));
      if (!product) throw new ApiError(400, `Món không tồn tại: ${item.product}`);
      const sizeAdj = product.sizes?.find((s) => s.name === item.size)?.priceAdjust || 0;
      const toppingTotal = (item.toppings || []).reduce((s, t) => s + Number(t.price || 0), 0);
      const unitPrice = Number(product.price) + Number(sizeAdj) + toppingTotal;
      const qty = Number(item.quantity || 1);
      return {
        product: product._id,
        name: product.name,
        image: product.image,
        quantity: qty,
        price: product.price,
        size: item.size || '',
        toppings: item.toppings || [],
        ice: item.ice ?? '100',
        sugar: item.sugar ?? '100',
        note: item.note || '',
        unitPrice,
        total: unitPrice * qty,
      };
    });
  }

  if (discount !== undefined) order.discount = Number(discount);
  if (discountType !== undefined) order.discountType = discountType;
  if (shippingFee !== undefined) order.shippingFee = Number(shippingFee);
  if (customer !== undefined) order.customer = customer;
  if (note !== undefined) order.note = note;

  if (table !== undefined) {
    const t = await Table.findById(table);
    if (t) {
      order.table = t._id;
      order.tableName = t.name;
    }
  }

  const calc = calcTotal(order.items, order.discount, order.discountType, order.shippingFee);
  order.subtotal = calc.subtotal;
  order.total = calc.total;

  await order.save();
  res.status(200).json({ success: true, data: order });
});

/** POST /api/orders/:id/pay - thanh toán + trừ kho + ghi doanh thu */
exports.payOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Không tìm thấy đơn hàng');
  if (order.status === 'paid') throw new ApiError(400, 'Đơn hàng đã được thanh toán');
  if (order.status === 'cancelled') throw new ApiError(400, 'Đơn hàng đã bị huỷ');

  const { paymentMethod = 'cash', amountPaid } = req.body;

  await deductStock(order.items);

  order.status = 'paid';
  order.paymentMethod = paymentMethod;
  order.paidAt = new Date();
  const paid = amountPaid !== undefined ? Number(amountPaid) : order.total;
  order.amountPaid = paid;
  order.change = Math.max(0, paid - order.total);
  await order.save();

  if (order.table && order.type === 'dine-in') {
    // Thanh toán xong KHÔNG tự dọn bàn - bàn vẫn là 'Có khách' cho tới khi
    // nhân viên xác nhận khách đã rời bàn (đổi trạng thái sang 'Cần dọn')
    await syncTableStatus(order.table);
  }

  await Transaction.create({
    type: 'income',
    category: 'Bán hàng',
    amount: order.total,
    description: `Đơn ${order.orderNo}${order.tableName ? ` - Bàn ${order.tableName}` : ''}`,
    order: order._id,
    createdBy: req.user._id,
    performedBy: req.user.fullName,
  });

  res.status(200).json({ success: true, message: 'Thanh toán thành công', data: order });
});

/** POST /api/orders/:id/cancel */
exports.cancelOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Không tìm thấy đơn hàng');
  if (order.status === 'paid') {
    await restoreStock(order.items);
  }
  order.status = 'cancelled';
  await order.save();
  if (order.table) {
    // Đơn bị huỷ -> bàn trở lại trạng thái Trống (nếu không còn đơn khác ở bàn)
    await syncTableStatus(order.table);
  }
  res.status(200).json({ success: true, message: 'Đã huỷ đơn', data: order });
});

/** POST /api/orders/:id/move - chuyển bàn */
exports.moveTable = asyncHandler(async (req, res) => {
  const { tableId } = req.body;
  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Không tìm thấy đơn hàng');
  if (order.status === 'cancelled') throw new ApiError(400, 'Không thể chuyển bàn cho đơn đã huỷ');

  const newTable = await Table.findById(tableId);
  if (!newTable) throw new ApiError(404, 'Không tìm thấy bàn mới');
  if (newTable.status === 'occupied') throw new ApiError(400, 'Bàn mới đang có khách');

  if (order.table) {
    const oldTable = await Table.findById(order.table);
    if (oldTable) {
      const otherOrders = await Order.countDocuments({
        table: oldTable._id,
        status: { $ne: 'cancelled' },
        _id: { $ne: order._id },
      });
      if (otherOrders === 0) {
        // Bàn cũ không còn đơn nào -> trở lại 'Cần dọn' nếu đơn đã thanh toán, ngược lại 'Trống'
        await syncTableStatus(oldTable._id);
      }
    }
  }

  order.table = newTable._id;
  order.tableName = newTable.name;
  newTable.status = 'occupied';
  await newTable.save();
  await order.save();

  res.status(200).json({ success: true, message: `Đã chuyển sang bàn ${newTable.name}`, data: order });
});

/** POST /api/orders/merge - gộp hoá đơn */
exports.mergeOrders = asyncHandler(async (req, res) => {
  const { orderIds, targetTableId } = req.body;
  if (!Array.isArray(orderIds) || orderIds.length < 2) {
    throw new ApiError(400, 'Cần ít nhất 2 đơn để gộp');
  }

  const orders = await Order.find({ _id: { $in: orderIds }, status: { $ne: 'cancelled' } });
  if (orders.length < 2) throw new ApiError(404, 'Không đủ đơn hàng hợp lệ để gộp');

  const [main, ...others] = orders;
  others.forEach((o) => {
    main.items.push(...o.items);
    if (o.table) main.table = o.table;
  });
  if (targetTableId) main.table = targetTableId;

  const calc = calcTotal(main.items, main.discount, main.discountType, main.shippingFee);
  main.subtotal = calc.subtotal;
  main.total = calc.total;
  if (main.table) {
    const t = await Table.findById(main.table);
    if (t) {
      main.tableName = t.name;
      t.status = 'occupied';
      await t.save();
    }
  }
  await main.save();

  // Huỷ các đơn bị gộp, đồng thời cập nhật lại trạng thái các bàn bị bỏ trống
  const mergedTableIds = [...new Set(others.map((o) => o.table).filter(Boolean).map(String))];
  await Order.updateMany({ _id: { $in: others.map((o) => o._id) } }, { status: 'cancelled' });
  for (const tid of mergedTableIds) {
    if (String(main.table) === tid) continue; // bàn đích vẫn đang có khách
    await syncTableStatus(tid);
  }

  res.status(200).json({ success: true, message: 'Đã gộp hoá đơn', data: main });
});
