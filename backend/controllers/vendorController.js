const {
  isExpired,
  calculateVendorRuleScore,
  combineVendorAndExceptions,
  getRiskLevel,
  getSecurityGrade,
  buildMlFeatures,
  calculateFinalScore
} = require('../utils/riskEngine');
const Vendor = require('../models/Vendor');
const Exception = require('../models/Exception');
const { getAnomalyScore } = require('../services/mlService');
const { generateAlerts } = require('../services/alertService');

async function recalculateVendorRisk(vendorDoc) {
  const exceptions = await Exception.find({ linkedVendor: vendorDoc._id });

  const baseRuleScore = calculateVendorRuleScore(vendorDoc);
  const combinedRuleScore = combineVendorAndExceptions(baseRuleScore, exceptions);

  const features = buildMlFeatures(vendorDoc, exceptions);
  const { anomalyScore, predictedRisk } = await getAnomalyScore(features);

  const finalScore = calculateFinalScore(combinedRuleScore, anomalyScore, predictedRisk);
  const riskLevel = getRiskLevel(finalScore);
  const securityGrade = getSecurityGrade(finalScore);

  vendorDoc.ruleScore = combinedRuleScore;
  vendorDoc.mlScore = anomalyScore;
  vendorDoc.predictedRisk = predictedRisk;
  vendorDoc.riskScore = finalScore;
  vendorDoc.riskLevel = riskLevel;
  vendorDoc.securityGrade = securityGrade;

  await vendorDoc.save();
  return vendorDoc;
}

// POST /api/vendors
exports.createVendor = async (req, res) => {
  try {
    const {
      name, dataAccess, certifications, contractEnd, breachStatus,
      vendorCategory, financialHealthScore, lastBreachDate, breachAcknowledged,
      accessRevoked, conflictingCertInfo, thirdPartyIncidents,
      complianceFrameworks, dataAccessScope,
      ndaSigned, dataProtectionCompliant, slaDefined,
      isStationaryVendor, businessImpact, contractClause
    } = req.body;

    if (!name || !contractEnd) {
      return res.status(400).json({ error: 'name and contractEnd are required' });
    }

    let vendor = new Vendor({
      name, dataAccess, certifications, contractEnd,
      breachStatus: breachStatus || false,
      vendorCategory: vendorCategory || 'Other',
      financialHealthScore: financialHealthScore ?? 75,
      lastBreachDate: lastBreachDate || null,
      breachAcknowledged: breachAcknowledged || false,
      accessRevoked: accessRevoked || false,
      conflictingCertInfo: conflictingCertInfo || false,
      thirdPartyIncidents: thirdPartyIncidents || 0,
      complianceFrameworks: complianceFrameworks || [],
      dataAccessScope: dataAccessScope || '',
      ndaSigned: ndaSigned || false,
      dataProtectionCompliant: dataProtectionCompliant || false,
      slaDefined: slaDefined || false,
      isStationaryVendor: isStationaryVendor || false,
      businessImpact: businessImpact || 'LOW',
      contractClause: contractClause || ''
    });

    vendor = await recalculateVendorRisk(vendor);
    res.status(201).json(vendor);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create vendor', details: err.message });
  }
};

// GET /api/vendors
exports.getVendors = async (req, res) => {
  try {
    const vendors = await Vendor.find().sort({ createdAt: -1 });
    const exceptions = await Exception.find().populate('linkedVendor', 'name');
    const alerts = generateAlerts(vendors, exceptions);

    res.json({
      vendors,
      alerts,
      summary: {
        totalVendors: vendors.length,
        highRiskVendors: vendors.filter(v => v.riskLevel === 'HIGH').length,
        expiredContracts: vendors.filter(v => isExpired(v.contractEnd)).length,
        accessRevocationQueue: vendors.filter(v => isExpired(v.contractEnd) && !v.accessRevoked).length
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch vendors', details: err.message });
  }
};

// GET /api/vendors/:id
exports.getVendorById = async (req, res) => {
  try {
    const vendor = await Vendor.findById(req.params.id);
    if (!vendor) return res.status(404).json({ error: 'Vendor not found' });

    const exceptions = await Exception.find({ linkedVendor: vendor._id });
    res.json({ vendor, exceptions });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch vendor', details: err.message });
  }
};

// POST /api/vendors/:id/revoke-access
exports.revokeAccess = async (req, res) => {
  try {
    const vendor = await Vendor.findById(req.params.id);
    if (!vendor) return res.status(404).json({ error: 'Vendor not found' });

    vendor.accessRevoked = true;
    const updated = await recalculateVendorRisk(vendor);
    res.json({ success: true, vendor: updated });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to revoke access', details: err.message });
  }
};

exports.recalculateVendorRisk = recalculateVendorRisk;
