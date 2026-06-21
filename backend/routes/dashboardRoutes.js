const express = require('express');
const router = express.Router();
const Vendor = require('../models/Vendor');
const Exception = require('../models/Exception');
const { generateAlerts } = require('../services/alertService');
const { isExpired } = require('../utils/riskEngine');

// GET /api/dashboard
router.get('/', async (req, res) => {
  try {
    const vendors = await Vendor.find();
    const exceptions = await Exception.find().populate('linkedVendor', 'name');
    const alerts = generateAlerts(vendors, exceptions);
    const now = Date.now();

    // Breakdown by vendor category
    const categoryMap = {};
    vendors.forEach(v => {
      const cat = v.vendorCategory || 'Other';
      if (!categoryMap[cat]) categoryMap[cat] = { total: 0, high: 0, medium: 0, low: 0 };
      categoryMap[cat].total++;
      categoryMap[cat][v.riskLevel?.toLowerCase()]++;
    });

    // Compliance framework impact
    const complianceImpact = {};
    const frameworkList = ['PCI-DSS', 'GDPR', 'SOC2', 'HIPAA', 'ISO27001', 'NIST', 'CCPA'];
    frameworkList.forEach(f => {
      const affected = vendors.filter(v => (v.complianceFrameworks || []).includes(f));
      complianceImpact[f] = {
        totalVendors: affected.length,
        highRisk: affected.filter(v => v.riskLevel === 'HIGH').length,
        mediumRisk: affected.filter(v => v.riskLevel === 'MEDIUM').length,
        expiredCerts: affected.filter(v =>
          (v.certifications || []).some(c => isExpired(c.expiryDate))
        ).length
      };
    });

    // Security grade distribution
    const gradeDistribution = { A: 0, B: 0, C: 0, D: 0, F: 0 };
    vendors.forEach(v => { if (v.securityGrade) gradeDistribution[v.securityGrade]++; });

    // Access revocation queue (contract expired, not yet revoked)
    const revocationQueue = vendors
      .filter(v => isExpired(v.contractEnd) && !v.accessRevoked)
      .map(v => ({ _id: v._id, name: v.name, category: v.vendorCategory, contractEnd: v.contractEnd, riskLevel: v.riskLevel }));

    // Recent breaches (within 90 days)
    const ninetyDaysAgo = new Date(now - 90 * 24 * 60 * 60 * 1000);
    const recentBreaches = vendors
      .filter(v => v.breachStatus && v.lastBreachDate && new Date(v.lastBreachDate) > ninetyDaysAgo)
      .map(v => ({ _id: v._id, name: v.name, category: v.vendorCategory, lastBreachDate: v.lastBreachDate, riskLevel: v.riskLevel }));

    // Category risk radar (for radar chart)
    const categoryRiskRadar = Object.entries(categoryMap).map(([cat, data]) => ({
      category: cat.replace('/Consultant', '').replace(' Provider', ''),
      riskScore: data.total ? Math.round((data.high * 100 + data.medium * 50) / data.total) : 0,
      total: data.total
    }));

    res.json({
      totalVendors: vendors.length,
      highRiskVendors: vendors.filter(v => v.riskLevel === 'HIGH').length,
      mediumRiskVendors: vendors.filter(v => v.riskLevel === 'MEDIUM').length,
      expiredContracts: vendors.filter(v => isExpired(v.contractEnd)).length,
      expiredExceptions: exceptions.filter(e => isExpired(e.expiryDate)).length,
      activeBreaches: vendors.filter(v => v.breachStatus).length,
      accessRevocationCount: revocationQueue.length,
      complianceGaps: alerts.filter(a => ['SECURITY_DOWNGRADE', 'CONFLICTING_CERT_INFO', 'NO_CERTIFICATION'].includes(a.type)).length,
      riskBreakdown: {
        HIGH: vendors.filter(v => v.riskLevel === 'HIGH').length,
        MEDIUM: vendors.filter(v => v.riskLevel === 'MEDIUM').length,
        LOW: vendors.filter(v => v.riskLevel === 'LOW').length
      },
      exceptionsByType: exceptions.reduce((acc, ex) => {
        acc[ex.type] = (acc[ex.type] || 0) + 1;
        return acc;
      }, {}),
      vendorRiskTrend: vendors
        .slice()
        .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
        .slice(0, 20)
        .map(v => ({ name: v.name, score: v.riskScore, level: v.riskLevel })),
      vendorsByCategory: categoryMap,
      categoryRiskRadar,
      complianceImpact,
      gradeDistribution,
      revocationQueue,
      recentBreaches,
      alerts
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load dashboard', details: err.message });
  }
});

module.exports = router;
