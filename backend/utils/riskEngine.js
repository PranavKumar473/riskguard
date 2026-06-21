/**
 * riskEngine.js
 * Enhanced rule-based risk scoring with:
 * - Vendor category baseline risk
 * - Financial health / bankruptcy risk
 * - Supply chain incident weighting
 * - Conflicting certification information (+fraud signal)
 * - Breach recency decay (recent breach scores higher)
 * - Data access scope vagueness detection
 * - Security grade derivation
 */

function isExpired(date) {
  if (!date) return false;
  return new Date(date).getTime() < Date.now();
}

/**
 * Days between two dates (positive = date is in the past)
 */
function daysSince(date) {
  if (!date) return null;
  return (Date.now() - new Date(date).getTime()) / (1000 * 60 * 60 * 24);
}

/**
 * Category-specific baseline risk addition.
 * Payment processors and MSPs have higher inherent risk.
 */
function getCategoryBaselineRisk(category) {
  const baselines = {
    'Payment Processor': 30,
    'Managed Service Provider': 20,
    'Cloud Provider': 15,
    'HR Platform': 15,
    'Integration Partner': 10,
    'Software Vendor': 10,
    'Contractor/Consultant': 5,
    'Other': 0
  };
  return baselines[category] || 0;
}

/**
 * Compliance framework baseline risk.
 * Stricter frameworks mean higher exposure if vendor is risky.
 */
function getComplianceRiskMultiplier(frameworks = []) {
  const weights = {
    'PCI-DSS': 1.3,
    'HIPAA': 1.25,
    'GDPR': 1.2,
    'SOC2': 1.1,
    'ISO27001': 1.1,
    'NIST': 1.05,
    'CCPA': 1.05
  };
  if (!frameworks.length) return 1.0;
  const max = Math.max(...frameworks.map(f => weights[f] || 1.0));
  return max;
}

/**
 * Compute rule-based risk score for a vendor (without exceptions).
 */
function calculateVendorRuleScore(vendor) {
  let score = 0;

  // --- Category baseline ---
  score += getCategoryBaselineRisk(vendor.vendorCategory);

  // --- Breach status with recency weighting ---
  if (vendor.breachStatus) {
    const days = daysSince(vendor.lastBreachDate);
    if (days !== null && days < 90) {
      score += 70; // Very recent breach — maximum penalty
    } else if (days !== null && days < 365) {
      score += 60; // Within a year
    } else if (days !== null && days < 730) {
      score += 50; // Within 2 years
    } else {
      score += 35; // Older breach, partial penalty
    }
    // Breach dismissed vs being fixed
    if (!vendor.breachAcknowledged) score += 10;
  }

  // --- Data access level ---
  if (vendor.dataAccess === 'PII') score += 30;
  else if (vendor.dataAccess === 'Financial') score += 25;

  // --- Vague data access scope ---
  const scope = (vendor.dataAccessScope || '').trim();
  if (scope.length < 20 && scope.length > 0) score += 10; // vague scope
  if (scope === '' || scope.toLowerCase().includes('main database')) score += 15;

  // --- Certifications ---
  const certs = vendor.certifications || [];
  const hasExpiredCert = certs.some(c => isExpired(c.expiryDate));
  if (hasExpiredCert) score += 20;

  // --- Conflicting cert info — vendor lying about cert status ---
  if (vendor.conflictingCertInfo) score += 35;

  // --- Contract expiry ---
  if (isExpired(vendor.contractEnd)) score += 40;

  // --- Access not revoked after contract ended (data exfiltration risk) ---
  if (isExpired(vendor.contractEnd) && !vendor.accessRevoked) score += 25;

  // --- Financial health (bankruptcy risk) ---
  const fh = vendor.financialHealthScore ?? 75;
  if (fh < 20) score += 40;
  else if (fh < 40) score += 25;
  else if (fh < 60) score += 10;

  // --- Supply chain / third-party incidents ---
  const incidents = vendor.thirdPartyIncidents || 0;
  if (incidents >= 3) score += 30;
  else if (incidents >= 1) score += incidents * 10;

  // --- No certs at all for high-access vendors ---
  if (certs.length === 0 && (vendor.dataAccess === 'PII' || vendor.dataAccess === 'Financial')) {
    score += 15;
  }

  // --- Vendor compliance inputs ---
  if (!vendor.ndaSigned) score += 20;
  if (!vendor.dataProtectionCompliant) score += 30;
  if (!vendor.slaDefined) score += 15;

  if (vendor.businessImpact === 'HIGH') score += 25;
  else if (vendor.businessImpact === 'MEDIUM') score += 10;

  // Stationary/critical vendor that is already high risk → compounding danger
  if (vendor.isStationaryVendor && score >= 80) score += 20;

  // Apply compliance framework multiplier
  const multiplier = getComplianceRiskMultiplier(vendor.complianceFrameworks);
  score = Math.round(score * multiplier);

  return score;
}

/**
 * Compute rule-based risk score for a single exception.
 */
function calculateExceptionRiskScore(exception) {
  let score = 0;
  if (isExpired(exception.expiryDate)) score += 40;
  if (exception.type === 'Admin') score += 30;
  if ((exception.reason || '').trim().length < 10) score += 10;
  return score;
}

/**
 * Combine vendor rule score with linked exceptions to get final rule score.
 */
function combineVendorAndExceptions(vendorBaseScore, exceptions = []) {
  let score = vendorBaseScore;

  if (exceptions.length > 0) {
    score += 20;
    const hasHighRiskException = exceptions.some(ex => {
      const exScore = typeof ex.riskScore === 'number'
        ? ex.riskScore
        : calculateExceptionRiskScore(ex);
      return exScore >= 40;
    });
    if (vendorBaseScore > 50 && hasHighRiskException) {
      score += 40;
    }
  }

  return score;
}

/**
 * Map a numeric score to a risk level.
 */
function getRiskLevel(score) {
  if (score >= 80) return 'HIGH';
  if (score >= 40) return 'MEDIUM';
  return 'LOW';
}

/**
 * Map a numeric score to a security grade (A-F).
 */
function getSecurityGrade(score) {
  if (score < 20) return 'A';
  if (score < 40) return 'B';
  if (score < 60) return 'C';
  if (score < 80) return 'D';
  return 'F';
}

/**
 * Build the numeric feature vector expected by the ML service.
 */
function buildMlFeatures(vendor, exceptions = []) {
  const dataAccessMap = { Internal: 0, Financial: 1, PII: 2 };
  const certExpired = (vendor.certifications || []).some(c => isExpired(c.expiryDate)) ? 1 : 0;

  return {
    breach: vendor.breachStatus ? 1 : 0,
    dataAccess: dataAccessMap[vendor.dataAccess] ?? 0,
    certExpired,
    contractExpired: isExpired(vendor.contractEnd) ? 1 : 0,
    exceptionCount: exceptions.length
  };
}

/**
 * Combine rule score, ML anomaly score, and ML predicted risk into a final score.
 */
function calculateFinalScore(ruleScore, anomalyScore, predictedRisk) {
  const normalizedAnomaly = (anomalyScore || 0) * 100;
  const safePredictedRisk = predictedRisk || 0;
  const final = (0.5 * ruleScore) + (0.25 * normalizedAnomaly) + (0.25 * safePredictedRisk);
  return Math.round(Math.min(final, 150)); // Cap at 150 to allow extreme cases
}

module.exports = {
  isExpired,
  daysSince,
  calculateVendorRuleScore,
  calculateExceptionRiskScore,
  combineVendorAndExceptions,
  getRiskLevel,
  getSecurityGrade,
  getCategoryBaselineRisk,
  buildMlFeatures,
  calculateFinalScore
};
