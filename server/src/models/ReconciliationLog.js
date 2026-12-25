import mongoose from 'mongoose';

const ReconciliationLogSchema = new mongoose.Schema({
  customerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Customer',
    required: false,
    index: true,
  },
  customerName: {
    type: String,
    required: true,
    trim: true,
  },
  phone: {
    type: String,
    required: true,
    trim: true,
  },
  balanceAtTime: {
    type: Number,
    required: true,
  },
  messageContent: {
    type: String,
    required: true,
  },
  status: {
    type: String,
    enum: ['PENDING', 'OPENED', 'CONFIRMED', 'SKIPPED'],
    default: 'PENDING',
    index: true,
  },
  openedAt: {
    type: Date,
  },
  confirmedAt: {
    type: Date,
  },
  notes: {
    type: String,
    default: '',
  },
  sentBy: {
    type: String,
    default: 'admin',
  },
  createdAt: {
    type: Date,
    default: Date.now,
    index: true,
  },
});

export default mongoose.model('ReconciliationLog', ReconciliationLogSchema);
