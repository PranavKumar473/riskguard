const mongoose = require('mongoose');

const CertificationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    expiryDate: { type: Date, required: true },
    isVerified: { type: Boolean, default: true } // false = vendor claims active but unverified
  },
  { _id: false }
);

const VendorSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },

    // Vendor category covering all ecosystem types
    vendorCategory: {
      type: String,
      enum: [
        'Cloud Provider',
        'Contractor/Consultant',
        'Software Vendor',
        'Integration Partner',
        'Managed Service Provider',
        'Payment Processor',
        'HR Platform',
        'Other'
      ],
      default: 'Other'
    },

    dataAccess: {
      type: String,
      enum: ['PII', 'Financial', 'Internal'],
      required: true,
      default: 'Internal'
    },

    // Free-text scope description (often vague in real orgs)
    dataAccessScope: { type: String, default: '' },

    certifications: { type: [CertificationSchema], default: [] },
    contractEnd: { type: Date, required: true },
    breachStatus: { type: Boolean, default: false },

    // When the breach actually occurred (for recency weighting)
    lastBreachDate: { type: Date, default: null },

    // Whether breach was acknowledged/being fixed vs dismissed
    breachAcknowledged: { type: Boolean, default: false },

    // Contract ended but data access not yet confirmed revoked
    accessRevoked: { type: Boolean, default: false },

    // Vendor claims cert is active but our records show expired
    conflictingCertInfo: { type: Boolean, default: false },

    // Count of supply-chain / third-party incidents affecting this vendor
    thirdPartyIncidents: { type: Number, default: 0 },

    // 0–100: lower = worse financial health (bankruptcy risk)
    financialHealthScore: { type: Number, default: 75, min: 0, max: 100 },

    // Compliance frameworks this vendor must adhere to
    complianceFrameworks: {
      type: [String],
      enum: ['PCI-DSS', 'GDPR', 'SOC2', 'HIPAA', 'ISO27001', 'NIST', 'CCPA'],
      default: []
    },

    // Vendor compliance inputs
    ndaSigned: { type: Boolean, default: false },
    dataProtectionCompliant: { type: Boolean, default: false },
    slaDefined: { type: Boolean, default: false },
    isStationaryVendor: { type: Boolean, default: false },
    businessImpact: {
      type: String,
      enum: ['LOW', 'MEDIUM', 'HIGH'],
      default: 'LOW'
    },
    contractClause: { type: String, default: '' },

    // Derived letter grade from riskScore
    securityGrade: { type: String, enum: ['A', 'B', 'C', 'D', 'F'], default: 'A' },

    // Scores
    riskScore: { type: Number, default: 0 },
    riskLevel: { type: String, enum: ['LOW', 'MEDIUM', 'HIGH'], default: 'LOW' },
    ruleScore: { type: Number, default: 0 },
    mlScore: { type: Number, default: 0 },
    predictedRisk: { type: Number, default: 0 }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Vendor', VendorSchema);
