import React from 'react';

const FRAMEWORK_META = {
  'PCI-DSS': { icon: '💳', color: 'var(--amber)', desc: 'Payment card security' },
  'GDPR':    { icon: '🇪🇺', color: 'var(--cyan)', desc: 'EU data privacy' },
  'SOC2':    { icon: '🔒', color: 'var(--green)', desc: 'Service org controls' },
  'HIPAA':   { icon: '🏥', color: 'var(--purple)', desc: 'Healthcare data' },
  'ISO27001':{ icon: '📋', color: 'var(--cyan)', desc: 'Info security mgmt' },
  'NIST':    { icon: '🇺🇸', color: 'var(--green)', desc: 'Cybersecurity framework' },
  'CCPA':    { icon: '🌴', color: 'var(--amber)', desc: 'CA consumer privacy' },
};

export default function ComplianceMatrix({ complianceImpact }) {
  if (!complianceImpact) return null;

  const frameworks = Object.entries(complianceImpact).filter(([, v]) => v.totalVendors > 0);
  const allFrameworks = Object.entries(complianceImpact);

  if (allFrameworks.every(([, v]) => v.totalVendors === 0)) {
    return (
      <div>
        <div className="card-header">
          <h3 className="card-title">Compliance Impact Matrix</h3>
        </div>
        <p className="muted" style={{ textAlign: 'center', padding: '2rem' }}>
          No compliance frameworks mapped yet. Assign frameworks to vendors on the Vendor Matrix page.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="card-header">
        <h3 className="card-title">Compliance Impact Matrix</h3>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--text-dim)' }}>
          {frameworks.length} frameworks active
        </span>
      </div>

      <div style={{ overflowX: 'auto' }}>
        <table className="compliance-matrix">
          <thead>
            <tr>
              <th style={{ textAlign: 'left', minWidth: 140 }}>Framework</th>
              <th>Vendors in Scope</th>
              <th>High Risk</th>
              <th>Medium Risk</th>
              <th>Expired Certs</th>
              <th>Exposure Level</th>
            </tr>
          </thead>
          <tbody>
            {allFrameworks.map(([fw, v]) => {
              const meta = FRAMEWORK_META[fw] || { icon: '📌', color: 'var(--text-muted)', desc: fw };
              const exposureScore = v.totalVendors > 0
                ? Math.round(((v.highRisk * 3 + v.mediumRisk * 1.5 + v.expiredCerts * 2) / v.totalVendors) * 20)
                : 0;
              const exposureLevel = exposureScore >= 60 ? 'CRITICAL' : exposureScore >= 30 ? 'HIGH' : exposureScore >= 10 ? 'MEDIUM' : 'LOW';
              const exposureColor = exposureLevel === 'CRITICAL' ? 'var(--red)' : exposureLevel === 'HIGH' ? 'var(--red)' : exposureLevel === 'MEDIUM' ? 'var(--amber)' : 'var(--green)';

              return (
                <tr key={fw}>
                  <td style={{ textAlign: 'left' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span>{meta.icon}</span>
                      <div>
                        <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: meta.color, fontSize: '0.82rem' }}>{fw}</div>
                        <div style={{ fontSize: '0.65rem', color: 'var(--text-dim)' }}>{meta.desc}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div className="compliance-cell">
                      <span className={`compliance-num ${v.totalVendors === 0 ? '' : 'safe'}`}>{v.totalVendors}</span>
                    </div>
                  </td>
                  <td>
                    <div className="compliance-cell">
                      <span className={`compliance-num ${v.highRisk > 0 ? 'danger' : 'safe'}`}>{v.highRisk}</span>
                    </div>
                  </td>
                  <td>
                    <div className="compliance-cell">
                      <span className={`compliance-num ${v.mediumRisk > 0 ? 'warning' : 'safe'}`}>{v.mediumRisk}</span>
                    </div>
                  </td>
                  <td>
                    <div className="compliance-cell">
                      <span className={`compliance-num ${v.expiredCerts > 0 ? 'danger' : 'safe'}`}>{v.expiredCerts}</span>
                    </div>
                  </td>
                  <td>
                    <div className="compliance-cell">
                      {v.totalVendors === 0 ? (
                        <span style={{ color: 'var(--text-dim)', fontSize: '0.75rem' }}>N/A</span>
                      ) : (
                        <span style={{
                          color: exposureColor,
                          fontFamily: 'var(--font-mono)',
                          fontWeight: 700,
                          fontSize: '0.72rem',
                          padding: '0.15rem 0.5rem',
                          background: exposureColor === 'var(--red)' ? 'var(--red-dim)' : exposureLevel === 'MEDIUM' ? 'var(--amber-dim)' : 'var(--green-dim)',
                          borderRadius: 4,
                          border: `1px solid ${exposureColor}40`
                        }}>
                          {exposureLevel}
                        </span>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div style={{ marginTop: '1rem', padding: '0.75rem', background: 'var(--surface-2)', borderRadius: 'var(--radius)', fontSize: '0.75rem', color: 'var(--text-dim)' }}>
        <strong style={{ color: 'var(--text-muted)' }}>Legend:</strong>{' '}
        <span style={{ color: 'var(--red)' }}>CRITICAL</span> = Multiple high-risk vendors with expired certs.{' '}
        <span style={{ color: 'var(--amber)' }}>HIGH</span> = Active high-risk vendors in scope.{' '}
        <span style={{ color: 'var(--green)' }}>LOW</span> = All vendors passing, no expired certs.
        Auditors expect you to resolve CRITICAL exposure before annual review.
      </div>
    </div>
  );
}
