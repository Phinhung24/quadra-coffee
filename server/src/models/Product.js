const mongoose = require('mongoose');

/** Lựa chọn size: S / M / L kèm giá chênh lệch */
const sizeOptionSchema = new mongoose.Schema(
  {
    name: { type: String, required: true }, // S | M | L
    priceAdjust: { type: Number, default: 0 },
  },
  { _id: false }
);

/** Topping kèm giá */
const toppingSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    price: { type: Number, default: 0 },
    isAvailable: { type: Boolean, default: true },
  },
  { _id: false }
);

/** Tùy chọn đá / đường */
const optionSchema = new mongoose.Schema(
  {
    ice: {
      type: [String],
      enum: ['0', '30', '50', '70', '100'],
      default: ['0', '30', '50', '70', '100'],
    },
    sugar: {
      type: [String],
      enum: ['0', '30', '50', '70', '100'],
      default: ['0', '30', '50', '70', '100'],
    },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Tên món là bắt buộc'], trim: true, index: true },
    description: { type: String, default: '' },
    image: { type: String, default: '' },
    price: { type: Number, required: [true, 'Giá là bắt buộc'], min: 0 },
    costPrice: { type: Number, default: 0, min: 0 }, // giá vốn để tính lợi nhuận
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Nhóm món là bắt buộc'],
      index: true,
    },
    sizes: { type: [sizeOptionSchema], default: [] },
    toppings: { type: [toppingSchema], default: [] },
    options: { type: optionSchema, default: () => ({}) },
    ingredients: [
      {
        _id: false,
        ingredient: { type: mongoose.Schema.Types.ObjectId, ref: 'Ingredient' },
        quantity: { type: Number, default: 0 }, // đơn vị tính theo tồn kho
        unit: { type: String, default: 'kg' },
      },
    ],
    isAvailable: { type: Boolean, default: true }, // ẩn/hiện (hết hàng)
    isFeatured: { type: Boolean, default: false },
    preparationTime: { type: Number, default: 3 }, // phút
  },
  { timestamps: true }
);

// Text index hỗ trợ tìm kiếm
productSchema.index({ name: 'text', description: 'text' });

module.exports = mongoose.model('Product', productSchema);
