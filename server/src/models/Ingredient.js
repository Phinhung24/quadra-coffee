const mongoose = require('mongoose');

const ingredientSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Tên nguyên liệu là bắt buộc'], unique: true, trim: true },
    unit: { type: String, required: true, enum: ['kg', 'g', 'l', 'ml', 'ly', 'cái', 'hạt', 'túi', 'hộp'] },
    stock: { type: Number, default: 0, min: 0 },
    minStock: { type: Number, default: 0, min: 0 },
    costPrice: { type: Number, default: 0, min: 0 }, // giá nhập mỗi đơn vị
    supplier: { type: String, default: '' },
    note: { type: String, default: '' },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// Ản/hiện theo tồn kho
ingredientSchema.virtual('isLowStock').get(function isLowStock() {
  return this.stock <= this.minStock;
});

ingredientSchema.set('toJSON', { virtuals: true });

module.exports = mongoose.model('Ingredient', ingredientSchema);
