const mongoose = require('mongoose');

/** Quản lý thu - chi */
const transactionSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['income', 'expense'],
      required: [true, 'Loại giao dịch là bắt buộc'],
    },
    category: { type: String, required: true },
    amount: { type: Number, required: [true, 'Số tiền là bắt buộc'], min: 0 },
    description: { type: String, default: '' },
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    performedBy: { type: String, default: '' },
    date: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Transaction', transactionSchema);
