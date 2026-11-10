const Order = require('../models/Order');
const Product = require('../models/Product');
const Transaction = require('../models/Transaction');
const Ingredient = require('../models/Ingredient');
const asyncHandler = require('../middleware/asyncHandler');

/** GET /api/stats/dashboard - tổng quan */
exports.dashboard = asyncHandler(async (req, res) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const todayOrders = await Order.find({
    status: 'paid',
    createdAt: { $gte: today, $lt: tomorrow },
  });

  const todayRevenue = todayOrders.reduce((s, o) => s + o.total, 0);
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const monthOrders = await Order.find({ status: 'paid', createdAt: { $gte: monthStart } });
  const monthRevenue = monthOrders.reduce((s, o) => s + o.total, 0);

  const lowStock = await Ingredient.find().sort({ stock: 1 });
  const lowStockCount = lowStock.filter((i) => i.stock <= i.minStock).length;

  const totalProducts = await Product.countDocuments({ isAvailable: true });

  res.status(200).json({
    success: true,
    data: {
      todayRevenue,
      todayOrderCount: todayOrders.length,
      monthRevenue,
      monthOrderCount: monthOrders.length,
      averageOrderValue: todayOrders.length ? Math.round(todayRevenue / todayOrders.length) : 0,
      lowStockCount,
      totalProducts,
    },
  });
});

/** GET /api/stats/revenue?from=&to= - doanh thu theo ngày */
exports.revenue = asyncHandler(async (req, res) => {
  const { from, to } = req.query;
  const start = from ? new Date(from) : new Date(Date.now() - 7 * 24 * 3600 * 1000);
  const end = to ? new Date(to) : new Date();

  const orders = await Order.find({
    status: 'paid',
    createdAt: { $gte: start, $lte: end },
  }).sort({ createdAt: 1 });

  // Nhóm theo ngày
  const byDay = new Map();
  orders.forEach((o) => {
    const key = o.createdAt.toISOString().slice(0, 10);
    if (!byDay.has(key)) byDay.set(key, { date: key, revenue: 0, orders: 0 });
    const row = byDay.get(key);
    row.revenue += o.total;
    row.orders += 1;
  });

  const revenueByDay = [...byDay.values()].map((r) => ({
    ...r,
    date: r.date,
    label: r.date.slice(5),
    revenue: r.revenue,
  }));

  // Nhóm theo tháng
  const byMonth = new Map();
  orders.forEach((o) => {
    const key = o.createdAt.toISOString().slice(0, 7);
    if (!byMonth.has(key)) byMonth.set(key, { month: key, revenue: 0, orders: 0 });
    const row = byMonth.get(key);
    row.revenue += o.total;
    row.orders += 1;
  });
  const revenueByMonth = [...byMonth.values()].map((r) => ({
    ...r,
    label: `${r.month.slice(5, 7)}/${r.month.slice(0, 4)}`,
  }));

  // Theo phương thức thanh toán
  const byPayment = {};
  orders.forEach((o) => {
    byPayment[o.paymentMethod] = (byPayment[o.paymentMethod] || 0) + o.total;
  });

  // Theo loại đơn
  const byType = {};
  orders.forEach((o) => {
    byType[o.type] = (byType[o.type] || 0) + o.total;
  });

  res.status(200).json({
    success: true,
    data: {
      totalRevenue: orders.reduce((s, o) => s + o.total, 0),
      totalOrders: orders.length,
      revenueByDay,
      revenueByMonth,
      byPayment,
      byType,
    },
  });
});

/** GET /api/stats/top-products */
exports.topProducts = asyncHandler(async (req, res) => {
  const { limit = 10 } = req.query;
  const orders = await Order.find({ status: 'paid' });

  const map = new Map();
  orders.forEach((o) => {
    o.items.forEach((it) => {
      const key = String(it.product);
      if (!map.has(key)) {
        map.set(key, { product: it.product, name: it.name, image: it.image, quantity: 0, revenue: 0 });
      }
      const row = map.get(key);
      row.quantity += it.quantity;
      row.revenue += it.total;
    });
  });

  const top = [...map.values()].sort((a, b) => b.quantity - a.quantity).slice(0, Number(limit));
  res.status(200).json({ success: true, count: top.length, data: top });
});

/** GET /api/stats/finance - thu chi & lợi nhuận */
exports.finance = asyncHandler(async (req, res) => {
  const { from, to } = req.query;
  const start = from ? new Date(from) : new Date(Date.now() - 30 * 24 * 3600 * 1000);
  const end = to ? new Date(to) : new Date();

  const transactions = await Transaction.find({ date: { $gte: start, $lte: end } });
  const income = transactions.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const expense = transactions.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);

  const orders = await Order.find({ status: 'paid', createdAt: { $gte: start, $lte: end } });
  const costOfGoods = orders.reduce((sum, o) => {
    return (
      sum +
      o.items.reduce((s, it) => s + Number(it.price * 0.35 * it.quantity), 0)
    );
  }, 0);

  // Theo ngày
  const byDay = new Map();
  transactions.forEach((t) => {
    const key = t.date.toISOString().slice(0, 10);
    if (!byDay.has(key)) byDay.set(key, { date: key, income: 0, expense: 0 });
    const row = byDay.get(key);
    if (t.type === 'income') row.income += t.amount;
    else row.expense += t.amount;
  });

  res.status(200).json({
    success: true,
    data: {
      income,
      expense,
      profit: income - expense,
      costOfGoods,
      netProfit: income - expense - costOfGoods,
      transactions,
      byDay: [...byDay.values()].map((r) => ({ ...r, label: r.date.slice(5) })),
    },
  });
});

/** GET /api/transactions */
exports.listTransactions = asyncHandler(async (req, res) => {
  const { type, from, to } = req.query;
  const query = {};
  if (type && type !== 'all') query.type = type;
  if (from || to) {
    query.date = {};
    if (from) query.date.$gte = new Date(from);
    if (to) query.date.$lte = new Date(to);
  }
  const transactions = await Transaction.find(query).sort({ date: -1 }).limit(200);
  res.status(200).json({ success: true, count: transactions.length, data: transactions });
});

/** POST /api/transactions - thêm chi */
exports.createTransaction = asyncHandler(async (req, res) => {
  const { type, category, amount, description, date } = req.body;
  const transaction = await Transaction.create({
    type,
    category,
    amount: Number(amount),
    description: description || '',
    date: date || new Date(),
    createdBy: req.user._id,
    performedBy: req.user.fullName,
  });
  res.status(201).json({ success: true, data: transaction });
});

/** DELETE /api/transactions/:id */
exports.deleteTransaction = asyncHandler(async (req, res) => {
  await Transaction.findByIdAndDelete(req.params.id);
  res.status(200).json({ success: true, message: 'Đã xoá giao dịch' });
});
