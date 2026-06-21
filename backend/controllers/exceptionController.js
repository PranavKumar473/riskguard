const Exception = require('../models/Exception');
const Vendor = require('../models/Vendor');
const { calculateExceptionRiskScore } = require('../utils/riskEngine');
const { recalculateVendorRisk } = require('./vendorController');
const { generateAlerts } = require('../services/alertService');

// POST /api/exceptions
exports.createException = async (req, res) => {
  try {
    const { type, reason, expiryDate, linkedVendor } = req.body;

    if (!type || !reason || !expiryDate || !linkedVendor) {
      return res.status(400).json({
        error: 'type, reason, expiryDate, and linkedVendor are required'
      });
    }

    const vendor = await Vendor.findById(linkedVendor);
    if (!vendor) {
      return res.status(404).json({ error: 'Linked vendor not found' });
    }

    const riskScore = calculateExceptionRiskScore({ type, reason, expiryDate });

    let exception = new Exception({ type, reason, expiryDate, linkedVendor, riskScore });
    exception = await exception.save();

    // Adding an exception changes the vendor's combined risk score
    await recalculateVendorRisk(vendor);

    res.status(201).json(exception);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create exception', details: err.message });
  }
};

// GET /api/exceptions
exports.getExceptions = async (req, res) => {
  try {
    const exceptions = await Exception.find()
      .populate('linkedVendor', 'name riskLevel')
      .sort({ createdAt: -1 });

    const vendors = await Vendor.find();
    const alerts = generateAlerts(vendors, exceptions);

    res.json({
      exceptions,
      alerts,
      summary: {
        totalExceptions: exceptions.length,
        expiredExceptions: exceptions.filter(
          (e) => new Date(e.expiryDate).getTime() < Date.now()
        ).length
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch exceptions', details: err.message });
  }
};

// PATCH /api/exceptions/:id/revoke
exports.revokeException = async (req, res) => {
  try {
    const exception = await Exception.findById(req.params.id);
    if (!exception) {
      return res.status(404).json({ error: 'Exception not found' });
    }

    const vendorId = exception.linkedVendor;
    await Exception.findByIdAndDelete(req.params.id);

    // Find linked vendor and recalculate risk
    const vendor = await Vendor.findById(vendorId);
    if (vendor) {
      await recalculateVendorRisk(vendor);
    }

    res.json({ success: true, message: 'Exception revoked and vendor risk recalculated' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to revoke exception', details: err.message });
  }
};
