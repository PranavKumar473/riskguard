const mongoose = require('mongoose');

const ExceptionSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['Admin', 'Firewall', 'Data'], required: true },
    reason: { type: String, required: true },
    expiryDate: { type: Date, required: true },
    linkedVendor: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', required: true },
    riskScore: { type: Number, default: 0 }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Exception', ExceptionSchema);
