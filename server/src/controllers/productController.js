const Product = require('../models/Product');
const Category = require('../models/Category');
const asyncHandler = require('../middleware/asyncHandler');
const { ApiError } = require('../middleware/errorHandler');
const { matches } = require('../utils/text');

/** GET /api/products?search=&category=&available= */
exports.listProducts = asyncHandler(async (req, res) => {
  const { search, category, available } = req.query;
  const query = {};

  if (category && category !== 'all') {
    query.category = category;
  }
  if (available === 'true') {
    query.isAvailable = true;
  }

  let products = await Product.find(query).populate('category', 'name slug color icon');

  // Tìm kiếm không dấu (tiếng Việt có/không dấu đều ra kết quả)
  if (search) {
    const kw = String(search).trim();
    products = products.filter(
      (p) =>
        matches(p.name, kw) ||
        matches(p.description, kw) ||
        (p.category && p.category.name && matches(p.category.name, kw))
    );
  }

  res.status(200).json({ success: true, count: products.length, data: products });
});

/** GET /api/products/:id */
exports.getProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id).populate('category');
  if (!product) throw new ApiError(404, 'Không tìm thấy món');
  res.status(200).json({ success: true, data: product });
});

/** POST /api/products */
exports.createProduct = asyncHandler(async (req, res) => {
  const {
    name, description, image, price, costPrice, category,
    sizes, toppings, options, ingredients, isAvailable, isFeatured, preparationTime,
  } = req.body;

  if (!name || price === undefined || !category) {
    throw new ApiError(400, 'Vui lòng nhập tên món, giá và nhóm món');
  }

  const product = await Product.create({
    name,
    description: description || '',
    image: image || '',
    price: Number(price),
    costPrice: Number(costPrice || 0),
    category,
    sizes: sizes || [],
    toppings: toppings || [],
    options: options || {},
    ingredients: ingredients || [],
    isAvailable: isAvailable !== undefined ? isAvailable : true,
    isFeatured: !!isFeatured,
    preparationTime: preparationTime || 3,
  });

  res.status(201).json({ success: true, data: product });
});

/** PUT /api/products/:id */
exports.updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new ApiError(404, 'Không tìm thấy món');

  const fields = [
    'name', 'description', 'image', 'price', 'costPrice', 'category',
    'sizes', 'toppings', 'options', 'ingredients', 'isAvailable', 'isFeatured', 'preparationTime',
  ];
  fields.forEach((f) => {
    if (req.body[f] !== undefined) product[f] = req.body[f];
  });
  if (req.body.price !== undefined) product.price = Number(req.body.price);
  if (req.body.costPrice !== undefined) product.costPrice = Number(req.body.costPrice);

  await product.save();
  res.status(200).json({ success: true, data: product });
});

/** PATCH /api/products/:id/toggle - ẩn/hiện món */
exports.toggleProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new ApiError(404, 'Không tìm thấy món');
  product.isAvailable = !product.isAvailable;
  await product.save();
  res.status(200).json({
    success: true,
    message: product.isAvailable ? 'Đã hiện món' : 'Đã ẩn món (tạm hết hàng)',
    data: product,
  });
});

/** DELETE /api/products/:id */
exports.deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new ApiError(404, 'Không tìm thấy món');
  await product.deleteOne();
  res.status(200).json({ success: true, message: 'Đã xoá món' });
});

/** GET /api/products/categories/list */
exports.listCategories = asyncHandler(async (req, res) => {
  const categories = await Category.find().sort({ sortOrder: 1, name: 1 });
  res.status(200).json({ success: true, count: categories.length, data: categories });
});
