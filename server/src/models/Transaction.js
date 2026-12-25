import mongoose from 'mongoose';

const TransactionSchema = new mongoose.Schema({
  customerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Customer',
    required: true,
    index: true,
  },
  type: {
    type: String,
    enum: ['SALE', 'PAYMENT', 'ADJUSTMENT'],
    required: true,
    index: true,
  },
  amount: {
    type: Number,
    required: true,
  },
  date: {
    type: Date,
    default: Date.now,
    index: true,
  },
  description: {
    type: String,
    trim: true,
    default: '',
  },
  paymentMethod: {
    type: String,
    trim: true,
    default: '',
  },
  reasonForAdjustment: {
    type: String,
    trim: true,
    default: '',
  },
  // In case of adjustment: can be positive (increases debt) or negative (decreases debt)
  adjustmentSign: {
    type: Number,
    enum: [1, -1],
    default: 1,
  },
  balanceAfter: {
    type: Number,
    default: 0,
  },
  createdBy: {
    type: String,
    default: 'admin',
  },
  isDeleted: {
    type: Boolean,
    default: false,
    index: true,
  },
  auditLog: [
    {
      action: { type: String, enum: ['CREATED', 'EDITED', 'DELETED'] },
      changedAt: { type: Date, default: Date.now },
      changedBy: { type: String, default: 'admin' },
      reason: { type: String, default: '' },
      previousData: { type: Object },
    },
  ],
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

export default mongoose.model('Transaction', TransactionSchema);
