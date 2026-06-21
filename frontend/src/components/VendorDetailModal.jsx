import React from 'react';

const FRAMEWORK_DETAILS = {
  'PCI-DSS': {
    icon: '💳',
    articles: ['Req 12.8 – Vendor mgmt', 'Req 12.9 – Data processor obligations'],
    risk: 'Cardholder data at risk. Breach triggers PCI forensic audit and potential card brand fines.',
  },
  'GDPR': {
    icon: '🇪🇺',
    articles: ['Art 28 – Data processor must have appropriate tech/org measures', 'Art 33 – Breach notification within 72 hours'],
    risk: 'Vendor breach = potential GDPR breach. Your org is liable. Up to 4% global revenue fine.',
  },
  'HIPAA': {
    icon: '🏥',
    articles: ['§164.308(b) – Business Associate Agreements', '§164.410 – Breach notification by vendor'],
    risk: 'PHI exposure triggers mandatory HHS notification. Civil penalties up to $1.9M/year per category.',
  },
  'SOC2': {
    icon: '🔒',
    articles: ['CC9.2 – Vendor risk management', 'A1.1 – Availability/integrity guarantees'],
    risk: 'SOC2 Type II audit will flag this vendor. Your own SOC2 report compliance is at risk.',
  },
  'ISO27001': {
    icon: '📋',
    articles: ['A.15.1 – Supplier relationships', 'A.15.2 – Supplier delivery management'],
    risk: 'ISO27001 certification requires annual supplier risk assessments. Unreviewed vendors = nonconformity.',
  },
  'NIST': {
    icon: '🇺🇸',
    articles: ['SP 800-53 SA-9 – External Info System Services', 'SP 800-53 IR-6 – Incident Reporting'],
    risk: 'NIST requires incident response plan to address vendor breaches. FedRAMP impact if applicable.',
  },
  'CCPA': {
    icon: '🌴',
    articles: ['§1798.100 – Consumer data rights', '§1798.150 – Data breach liability'],
    risk: 'Vendor holding CA consumer data. Breach = $750/consumer civil liability + AG enforcement.',
  },
  'SOX': {
    icon: '⚖️',
    articles: ['SOX 404 – Internal controls over financial reporting', 'SOX 302 – CEO/CFO certifications'],
    risk: 'Financial data vendor controls must be evaluated. Weak vendor controls = SOX material weakness.',
  },
};

function DaysUntil({ date }) {
  if (!date) return <span className="risk-factor-val warn">N/A</span>;
  const days = Math.round((new Date(date).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  if (days < 0) return <span className="risk-factor-val bad">{Math.abs(days)}d EXPIRED</span>;
  if (days <= 7) return <span className="risk-factor-val bad">{days}d (CRITICAL)</span>;
  if (days <= 30) return <span className="risk-factor-val warn">{days}d (WARNING)</span>;
  return <span className="risk-factor-val ok">{days}d</span>;
}

function RiskFactorBreakdown({ vendor }) {
  const isExpired = (d) => d && new Date(d).getTime() < Date.now();

  const factors = [
    {
      label: 'Breach Status',
      value: vendor.breachStatus
        ? <span className="risk-factor-val bad">⚠ CONFIRMED BREACH</span>
        : <span className="risk-factor-val ok">✓ None</span>
    },
    {
      label: 'Last Breach Date',
      value: vendor.lastBreachDate
        ? <DaysUntil date={vendor.lastBreachDate} />
        : <span className="risk-factor-val ok">N/A</span>
    },
    {
      label: 'Breach Acknowledged',
      value: vendor.breachStatus
        ? vendor.breachAcknowledged
          ? <span className="risk-factor-val warn">Yes (in remediation)</span>
          : <span className="risk-factor-val bad">NO — vendor silent</span>
        : <span className="risk-factor-val ok">N/A</span>
    },
    {
      label: 'Data Access Level',
      value: vendor.dataAccess === 'PII'
        ? <span className="risk-factor-val bad">PII — Personal Data</span>
        : vendor.dataAccess === 'Financial'
          ? <span className="risk-factor-val warn">Financial Data</span>
          : <span className="risk-factor-val ok">Internal Only</span>
    },
    {
      label: 'Data Access Scope',
      value: (vendor.dataAccessScope || '').length < 10
        ? <span className="risk-factor-val bad">⚠ UNDOCUMENTED / VAGUE</span>
        : <span className="risk-factor-val ok">Documented</span>
    },
    {
      label: 'Contract Status',
      value: isExpired(vendor.contractEnd)
        ? <span className="risk-factor-val bad">EXPIRED {new Date(vendor.contractEnd).toLocaleDateString()}</span>
        : <span className="risk-factor-val ok">Active until {new Date(vendor.contractEnd).toLocaleDateString()}</span>
    },
    {
      label: 'Access Revoked',
      value: vendor.accessRevoked
        ? <span className="risk-factor-val ok">✓ Revoked</span>
        : isExpired(vendor.contractEnd)
          ? <span className="risk-factor-val bad">NOT REVOKED — DATA EXFIL RISK</span>
          : <span className="risk-factor-val ok">Active (contract valid)</span>
    },
    {
      label: 'Cert Conflict',
      value: vendor.conflictingCertInfo
        ? <span className="risk-factor-val bad">⚡ CONFLICT — Vendor lying about cert status</span>
        : <span className="risk-factor-val ok">No conflict</span>
    },
    {
      label: 'Financial Health',
      value: (vendor.financialHealthScore ?? 75) < 25
        ? <span className="risk-factor-val bad">{vendor.financialHealthScore}/100 DISTRESSED</span>
        : (vendor.financialHealthScore ?? 75) < 50
          ? <span className="risk-factor-val warn">{vendor.financialHealthScore}/100 At Risk</span>
          : <span className="risk-factor-val ok">{vendor.financialHealthScore}/100 Stable</span>
    },
    {
      label: 'Supply Chain Incidents',
      value: (vendor.thirdPartyIncidents || 0) >= 2
        ? <span className="risk-factor-val bad">{vendor.thirdPartyIncidents} INCIDENTS</span>
        : (vendor.thirdPartyIncidents || 0) >= 1
          ? <span className="risk-factor-val warn">{vendor.thirdPartyIncidents} incident</span>
          : <span className="risk-factor-val ok">None</span>
    },
    {
      label: 'Certifications',
      value: (vendor.certifications || []).length === 0
        ? <span className="risk-factor-val bad">NONE — compliance gap</span>
        : <span className="risk-factor-val ok">{vendor.certifications.length} cert(s)</span>
    },
  ];

  return (
    <div className="modal-section" style={{ gridColumn: 'span 2' }}>
      <div className="modal-section-title">⚙ Risk Factor Analysis</div>
      {factors.map(({ label, value }) => (
        <div className="risk-factor-row" key={label}>
          <span className="risk-factor-label">{label}</span>
          {value}
        </div>
      ))}
    </div>
  );
}

function ComplianceImpact({ frameworks }) {
  if (!frameworks || frameworks.length === 0) {
    return (
      <div className="modal-section">
        <div className="modal-section-title">⚖ Compliance Framework Impact</div>
        <p className="muted" style={{ fontSize: '0.8rem' }}>No compliance frameworks mapped. Assess if vendor should be governed under GDPR, NIST, or PCI-DSS.</p>
      </div>
    );
  }

  return (
    <div className="modal-section" style={{ gridColumn: 'span 2' }}>
      <div className="modal-section-title">⚖ Compliance Framework Impact</div>
      {frameworks.map(fw => {
        const detail = FRAMEWORK_DETAILS[fw] || { icon: '📌', articles: [], risk: `${fw} compliance obligations apply.` };
        return (
          <div key={fw} style={{ marginBottom: '1rem', paddingBottom: '0.75rem', borderBottom: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
              <span>{detail.icon}</span>
              <span className="framework-name">{fw}</span>
            </div>
            {detail.articles.map(a => (
              <div key={a} className="framework-desc" style={{ marginBottom: '0.2rem', paddingLeft: '1.5rem' }}>• {a}</div>
            ))}
            <div style={{
              marginTop: '0.4rem',
              padding: '0.4rem 0.6rem',
              background: 'rgba(255,45,85,0.06)',
              border: '1px solid rgba(255,45,85,0.15)',
              borderRadius: 6,
              fontSize: '0.75rem',
              color: 'var(--red)'
            }}>
              ⚠ {detail.risk}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function CertificationStatus({ certifications }) {
  if (!certifications || certifications.length === 0) {
    return (
      <div className="modal-section">
        <div className="modal-section-title">🏆 Certifications</div>
        <p style={{ color: 'var(--red)', fontSize: '0.82rem' }}>⚠ No certifications on file. This is a compliance gap for vendors with PII or Financial access.</p>
      </div>
    );
  }

  return (
    <div className="modal-section">
      <div className="modal-section-title">🏆 Certifications</div>
      {certifications.map((cert, i) => {
        const expired = new Date(cert.expiryDate).getTime() < Date.now();
        const daysLeft = Math.round((new Date(cert.expiryDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
        return (
          <div key={i} className="risk-factor-row">
            <div>
              <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>{cert.name}</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                {cert.isVerified ? '✓ Independently verified' : '⚠ Vendor self-reported — UNVERIFIED'}
              </div>
            </div>
            <div>
              {expired
                ? <span className="risk-factor-val bad">EXPIRED {Math.abs(daysLeft)}d ago</span>
                : daysLeft <= 7
                  ? <span className="risk-factor-val bad">Expires in {daysLeft}d!</span>
                  : daysLeft <= 30
                    ? <span className="risk-factor-val warn">Expires in {daysLeft}d</span>
                    : <span className="risk-factor-val ok">Valid {daysLeft}d</span>
              }
            </div>
          </div>
        );
      })}
    </div>
  );
}

function generateAuditReport(vendor) {
  const isExpired = (d) => d && new Date(d).getTime() < Date.now();
  const now = new Date().toLocaleString();

  const lines = [
    `RISKGUARD VENDOR RISK REPORT`,
    `Generated: ${now}`,
    `==================================================`,
    ``,
    `VENDOR: ${vendor.name}`,
    `Category: ${vendor.vendorCategory}`,
    `Security Grade: ${vendor.securityGrade}`,
    `Risk Score: ${vendor.riskScore} / 150`,
    `Risk Level: ${vendor.riskLevel}`,
    ``,
    `DATA ACCESS`,
    `  Level: ${vendor.dataAccess}`,
    `  Scope: ${vendor.dataAccessScope || 'UNDOCUMENTED'}`,
    ``,
    `CONTRACT`,
    `  End Date: ${new Date(vendor.contractEnd).toLocaleDateString()}`,
    `  Status: ${isExpired(vendor.contractEnd) ? 'EXPIRED' : 'ACTIVE'}`,
    `  Access Revoked: ${vendor.accessRevoked ? 'YES' : 'NO'}`,
    ``,
    `SECURITY INCIDENTS`,
    `  Breach Status: ${vendor.breachStatus ? 'CONFIRMED BREACH' : 'None'}`,
    vendor.lastBreachDate ? `  Last Breach: ${new Date(vendor.lastBreachDate).toLocaleDateString()}` : '',
    `  Breach Acknowledged: ${vendor.breachAcknowledged ? 'Yes' : 'No'}`,
    `  Cert Conflict: ${vendor.conflictingCertInfo ? 'YES - VENDOR MISREPRESENTING CERT STATUS' : 'No'}`,
    `  Supply Chain Incidents: ${vendor.thirdPartyIncidents || 0}`,
    ``,
    `FINANCIAL HEALTH`,
    `  Score: ${vendor.financialHealthScore ?? 75}/100`,
    (vendor.financialHealthScore ?? 75) < 25 ? `  WARNING: CRITICAL FINANCIAL DISTRESS — bankruptcy risk` : '',
    ``,
    `COMPLIANCE FRAMEWORKS`,
    ...(vendor.complianceFrameworks || []).map(fw => {
      const d = FRAMEWORK_DETAILS[fw] || {};
      return `  [${fw}] ${(d.articles || []).join(', ')}`;
    }),
    ``,
    `CERTIFICATIONS`,
    ...(vendor.certifications || []).length === 0
      ? ['  NONE — compliance gap for this access level']
      : (vendor.certifications || []).map(c => {
          const exp = new Date(c.expiryDate).getTime() < Date.now();
          return `  ${c.name}: ${exp ? 'EXPIRED' : 'VALID'} (${new Date(c.expiryDate).toLocaleDateString()}) | Verified: ${c.isVerified}`;
        }),
    ``,
    `AUDITOR RECOMMENDATION`,
    vendor.riskLevel === 'HIGH'
      ? `  IMMEDIATE ACTION REQUIRED: This vendor poses critical risk. Review access, require remediation plan within 30 days.`
      : vendor.riskLevel === 'MEDIUM'
        ? `  MONITOR CLOSELY: Schedule vendor security review within 90 days. Address open compliance gaps.`
        : `  ROUTINE MONITORING: Annual vendor review sufficient. No immediate action required.`,
    ``,
    `Framework Alignment:`,
    `  GDPR Art 28: ${(vendor.complianceFrameworks || []).includes('GDPR') ? 'REQUIRED — data processor agreement needed' : 'Not applicable'}`,
    `  GDPR Art 33: ${vendor.breachStatus ? 'CRITICAL — vendor breach may trigger 72hr notification' : 'No current breach'}`,
    `  NIST SP 800-53 SA-9: Third-party service requirements apply`,
    `  SOX 404: ${(vendor.complianceFrameworks || []).includes('PCI-DSS') || vendor.dataAccess === 'Financial' ? 'REQUIRED — financial control dependency documented' : 'Review if financial system dependency exists'}`,
    ``,
    `==================================================`,
    `Report generated by RiskGuard — Vendor Threat Intelligence Platform`,
  ].filter(l => l !== '');

  return lines.join('\n');
}

export default function VendorDetailModal({ vendor, onClose, onRevoke }) {
  if (!vendor) return null;

  const isExpired = (d) => d && new Date(d).getTime() < Date.now();
  const contractExpired = isExpired(vendor.contractEnd);

  const handleDownloadReport = () => {
    const report = generateAuditReport(vendor);
    const blob = new Blob([report], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `riskguard-${vendor.name.replace(/\s+/g, '-').toLowerCase()}-report.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-panel">
        <button className="modal-close" onClick={onClose}>✕</button>

        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem', paddingRight: '2.5rem' }}>
            <div className={`grade-badge ${vendor.securityGrade || 'C'}`} style={{ width: 48, height: 48, fontSize: '1.3rem' }}>
              {vendor.securityGrade || 'C'}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                <h2 style={{ fontFamily: 'var(--font-head)', fontWeight: 700, fontSize: '1.4rem', color: 'var(--text)' }}>
                  {vendor.name}
                </h2>
                <span className={`risk-badge ${vendor.riskLevel}`}>{vendor.riskLevel}</span>
                {vendor.breachStatus && <span className="warning-tag danger">⚠ BREACHED</span>}
                {vendor.conflictingCertInfo && <span className="warning-tag conflict">⚡ CERT CONFLICT</span>}
                {contractExpired && !vendor.accessRevoked && <span className="warning-tag danger">🔓 ACCESS NOT REVOKED</span>}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginTop: '0.5rem' }}>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  {vendor.vendorCategory}
                </span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--text-dim)' }}>
                  Risk Score: <strong style={{ color: vendor.riskScore >= 80 ? 'var(--red)' : vendor.riskScore >= 40 ? 'var(--amber)' : 'var(--green)' }}>{vendor.riskScore}</strong>/150
                </span>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', flexShrink: 0 }}>
              <button className="report-btn" onClick={handleDownloadReport} title="Generate 15-min audit report">
                📄 Audit Report
              </button>
              {contractExpired && !vendor.accessRevoked && (
                <button className="btn btn-danger" onClick={() => { onRevoke(vendor._id); onClose(); }}>
                  🔓 Revoke Access
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="modal-body">
          <div style={{ background: 'var(--surface-2)', borderRadius: 'var(--radius)', padding: '0.75rem 1rem', marginBottom: '1.25rem', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
            <strong style={{ color: 'var(--text-dim)', fontFamily: 'var(--font-mono)', fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Data Access Scope</strong>
            <div style={{ marginTop: '0.25rem', color: (vendor.dataAccessScope || '').length < 10 ? 'var(--red)' : 'var(--text)' }}>
              {(vendor.dataAccessScope || '').length < 10 ? '⚠ UNDOCUMENTED — access scope not specified. This is a compliance risk.' : vendor.dataAccessScope}
            </div>
          </div>

          <div className="modal-grid">
            <RiskFactorBreakdown vendor={vendor} />
            <CertificationStatus certifications={vendor.certifications} />
            <ComplianceImpact frameworks={vendor.complianceFrameworks} />
          </div>

          <div style={{ marginTop: '1.25rem', padding: '0.75rem 1rem', background: 'rgba(0,200,255,0.04)', border: '1px solid rgba(0,200,255,0.15)', borderRadius: 'var(--radius)', fontSize: '0.78rem' }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--cyan)', marginBottom: '0.35rem' }}>
              ⏱ Operational Efficiency Target
            </div>
            <span style={{ color: 'var(--text-muted)' }}>
              This report can be used to answer &ldquo;Is {vendor.name} compliant?&rdquo; in &lt;5 minutes. Download the Audit Report to satisfy 15-min audit-readiness requirement.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
