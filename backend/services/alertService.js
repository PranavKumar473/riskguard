const { isExpired, daysSince } = require('../utils/riskEngine');

/**
 * Enhanced alert generation with proactive, pre-incident alerts.
 * Alert categories:
 *   - BREACH_* : active breach detected
 *   - ACCESS_*  : data access control issues
 *   - CERT_*    : certification lifecycle
 *   - CONTRACT_*: contract lifecycle
 *   - FINANCIAL_*: financial health risks
 *   - SUPPLY_CHAIN_*: third-party/upstream incidents
 *   - COMPLIANCE_*: regulatory/framework exposure
 *   - EXCEPTION_*: policy exceptions
 */
function generateAlerts(vendors = [], exceptions = []) {
  const alerts = [];
  const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
  const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
  const nintyDaysMs = 90 * 24 * 60 * 60 * 1000;

  vendors.forEach((vendor) => {
    // ── BREACH ALERTS ────────────────────────────────────────────────────────
    if (vendor.breachStatus) {
      const days = daysSince(vendor.lastBreachDate);
      const isRecent = days !== null && days < 90;

      alerts.push({
        type: 'BREACH_DETECTED',
        message: `🔴 BREACH: "${vendor.name}" ${isRecent ? `(${Math.round(days)}d ago)` : 'has a known breach'} — ${vendor.dataAccess} data exposed`,
        vendorId: vendor._id,
        vendorName: vendor.name,
        category: vendor.vendorCategory,
        priority: isRecent ? 'CRITICAL' : 'HIGH',
        actionRequired: true,
        complianceImpact: vendor.complianceFrameworks || []
      });

      if (!vendor.breachAcknowledged) {
        alerts.push({
          type: 'BREACH_UNACKNOWLEDGED',
          message: `⚠ "${vendor.name}" has an unacknowledged breach — vendor has not confirmed remediation`,
          vendorId: vendor._id,
          vendorName: vendor.name,
          priority: 'HIGH',
          actionRequired: true
        });
      }
    }

    // ── ACCESS REVOCATION ALERTS ─────────────────────────────────────────────
    if (isExpired(vendor.contractEnd) && !vendor.accessRevoked) {
      alerts.push({
        type: 'ACCESS_NOT_REVOKED',
        message: `🔓 ACCESS RISK: "${vendor.name}" contract ended ${new Date(vendor.contractEnd).toLocaleDateString()} but access has NOT been revoked — potential data exfiltration`,
        vendorId: vendor._id,
        vendorName: vendor.name,
        category: vendor.vendorCategory,
        priority: 'CRITICAL',
        actionRequired: true,
        complianceImpact: vendor.complianceFrameworks || []
      });
    }

    // ── CONTRACT ALERTS ───────────────────────────────────────────────────────
    if (isExpired(vendor.contractEnd)) {
      const priority = (vendor.breachStatus || !vendor.accessRevoked) ? 'HIGH' : 'MEDIUM';
      alerts.push({
        type: 'EXPIRED_CONTRACT',
        message: `Contract expired: "${vendor.name}" (ended ${new Date(vendor.contractEnd).toLocaleDateString()})`,
        vendorId: vendor._id,
        vendorName: vendor.name,
        priority,
        category: vendor.vendorCategory
      });
    } else {
      const timeToExpiry = new Date(vendor.contractEnd).getTime() - Date.now();
      if (timeToExpiry < sevenDaysMs) {
        alerts.push({
          type: 'CONTRACT_EXPIRING_CRITICAL',
          message: `⏰ CONTRACT: "${vendor.name}" expires in ${Math.ceil(timeToExpiry / (1000 * 60 * 60 * 24))} days — initiate access revocation plan NOW`,
          vendorId: vendor._id,
          vendorName: vendor.name,
          priority: 'HIGH',
          actionRequired: true
        });
      } else if (timeToExpiry < thirtyDaysMs) {
        alerts.push({
          type: 'EXPIRING_CONTRACT',
          message: `Contract expiring in ${Math.ceil(timeToExpiry / (1000 * 60 * 60 * 24))} days: "${vendor.name}"`,
          vendorId: vendor._id,
          vendorName: vendor.name,
          priority: 'MEDIUM'
        });
      }
    }

    // ── CERTIFICATION ALERTS ──────────────────────────────────────────────────
    (vendor.certifications || []).forEach((cert) => {
      if (isExpired(cert.expiryDate)) {
        // Check for PCI-DSS/HIPAA vendors — security downgrade is regulatory breach
        const isRegulated = (vendor.complianceFrameworks || []).some(f =>
          ['PCI-DSS', 'HIPAA', 'SOC2'].includes(f)
        );
        alerts.push({
          type: isRegulated ? 'SECURITY_DOWNGRADE' : 'EXPIRED_CERTIFICATION',
          message: isRegulated
            ? `🚨 SECURITY DOWNGRADE: "${vendor.name}" "${cert.name}" expired — LIVE ${vendor.complianceFrameworks.join('/')} exposure. Do NOT wait for audit.`
            : `Expired cert: "${vendor.name}" — "${cert.name}" (expired ${new Date(cert.expiryDate).toLocaleDateString()})`,
          vendorId: vendor._id,
          vendorName: vendor.name,
          priority: isRegulated ? 'CRITICAL' : 'MEDIUM',
          actionRequired: isRegulated,
          complianceImpact: vendor.complianceFrameworks || []
        });
      } else {
        const timeToExpiry = new Date(cert.expiryDate).getTime() - Date.now();
        if (timeToExpiry < sevenDaysMs) {
          alerts.push({
            type: 'CERT_EXPIRING_CRITICAL',
            message: `⏰ CERT: "${vendor.name}" "${cert.name}" expires in ${Math.ceil(timeToExpiry / (1000 * 60 * 60 * 24))} days — pre-emptive PCI-DSS exposure risk`,
            vendorId: vendor._id,
            vendorName: vendor.name,
            priority: 'HIGH',
            actionRequired: true,
            complianceImpact: vendor.complianceFrameworks || []
          });
        }
      }
    });

    // ── CONFLICTING CERT INFO ALERT ───────────────────────────────────────────
    if (vendor.conflictingCertInfo) {
      alerts.push({
        type: 'CONFLICTING_CERT_INFO',
        message: `⚡ CONFLICT: "${vendor.name}" claims certifications are current but our records show expired — possible falsification`,
        vendorId: vendor._id,
        vendorName: vendor.name,
        priority: 'HIGH',
        actionRequired: true
      });
    }

    // ── ML / ANOMALY RISK ALERTS ──────────────────────────────────────────────
    if (vendor.predictedRisk > 80) {
      alerts.push({
        type: 'HIGH_ML_RISK',
        message: `🤖 ML PREDICTION: "${vendor.name}" anomaly model predicts high risk (score: ${Math.round(vendor.predictedRisk)}) — investigate before incident occurs`,
        vendorId: vendor._id,
        vendorName: vendor.name,
        priority: 'HIGH'
      });
    } else if (vendor.mlScore > 0.7) {
      alerts.push({
        type: 'HIGH_ANOMALY',
        message: `Anomaly detected: "${vendor.name}" behavior deviates from normal pattern (anomaly score: ${vendor.mlScore})`,
        vendorId: vendor._id,
        vendorName: vendor.name,
        priority: 'MEDIUM'
      });
    }

    // ── FINANCIAL HEALTH ALERTS ───────────────────────────────────────────────
    const fh = vendor.financialHealthScore ?? 75;
    if (fh < 25) {
      alerts.push({
        type: 'FINANCIAL_DISTRESS',
        message: `📉 FINANCIAL: "${vendor.name}" health score is ${fh}/100 — critical bankruptcy risk. Data continuity and credential exposure threat.`,
        vendorId: vendor._id,
        vendorName: vendor.name,
        priority: 'HIGH',
        actionRequired: true
      });
    } else if (fh < 45) {
      alerts.push({
        type: 'FINANCIAL_CONCERN',
        message: `Financial health warning: "${vendor.name}" score ${fh}/100 — monitor for deterioration`,
        vendorId: vendor._id,
        vendorName: vendor.name,
        priority: 'MEDIUM'
      });
    }

    // ── SUPPLY CHAIN / THIRD-PARTY INCIDENTS ─────────────────────────────────
    if (vendor.thirdPartyIncidents > 0) {
      alerts.push({
        type: 'SUPPLY_CHAIN_INCIDENT',
        message: `🔗 SUPPLY CHAIN: "${vendor.name}" has ${vendor.thirdPartyIncidents} third-party incident(s) — upstream vendor breach may expose your data`,
        vendorId: vendor._id,
        vendorName: vendor.name,
        priority: vendor.thirdPartyIncidents >= 2 ? 'HIGH' : 'MEDIUM',
        actionRequired: vendor.thirdPartyIncidents >= 2
      });
    }

    // ── NO CERTS FOR HIGH-ACCESS VENDORS ─────────────────────────────────────
    const certs = vendor.certifications || [];
    if (certs.length === 0 && (vendor.dataAccess === 'PII' || vendor.dataAccess === 'Financial')) {
      alerts.push({
        type: 'NO_CERTIFICATION',
        message: `"${vendor.name}" has ${vendor.dataAccess} data access but ZERO certifications — compliance gap`,
        vendorId: vendor._id,
        vendorName: vendor.name,
        priority: 'MEDIUM'
      });
    }

    // ── VENDOR CATEGORY–SPECIFIC ALERTS ──────────────────────────────────────
    if (vendor.vendorCategory === 'Payment Processor' && vendor.riskLevel === 'HIGH') {
      alerts.push({
        type: 'PAYMENT_PROCESSOR_HIGH_RISK',
        message: `💳 CRITICAL: Payment processor "${vendor.name}" is HIGH risk — immediate PCI-DSS compliance review required`,
        vendorId: vendor._id,
        vendorName: vendor.name,
        priority: 'CRITICAL',
        actionRequired: true,
        complianceImpact: ['PCI-DSS']
      });
    }
  });

  // ── EXCEPTION ALERTS ─────────────────────────────────────────────────────
  exceptions.forEach((exception) => {
    if (isExpired(exception.expiryDate)) {
      alerts.push({
        type: 'EXPIRED_EXCEPTION',
        message: `Exception "${exception.type}" (vendor: ${exception.linkedVendor?.name || exception.linkedVendor}) has expired — policy violation active`,
        exceptionId: exception._id,
        vendorId: exception.linkedVendor?._id || exception.linkedVendor,
        priority: 'MEDIUM'
      });
    }
  });

  // Sort: CRITICAL first, then HIGH, MEDIUM, LOW
  const priorityOrder = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
  alerts.sort((a, b) => (priorityOrder[a.priority] ?? 4) - (priorityOrder[b.priority] ?? 4));

  return alerts;
}

module.exports = { generateAlerts };
