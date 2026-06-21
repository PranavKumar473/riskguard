import React from 'react';

export default function SecurityGauge({ dashboard }) {
  if (!dashboard) return null;

  const total = dashboard.totalVendors || 1;
  const high = dashboard.riskBreakdown?.HIGH || 0;
  const med = dashboard.riskBreakdown?.MEDIUM || 0;
  const pct = ((high * 2 + med) / (total * 2)) * 100;

  let level = 'LOW';
  if (pct > 60) level = 'CRITICAL';
  else if (pct > 40) level = 'HIGH';
  else if (pct > 20) level = 'ELEVATED';
  else if (pct > 10) level = 'GUARDED';

  return (
    <div className="hero-banner">
      <div className="hero-threat-level">
        <div className="threat-level-indicator">
          <div className="threat-level-label">CURRENT THREAT LEVEL</div>
          <div className={`threat-level-value ${level}`}>{level}</div>
        </div>
        <div className="hero-stats">
          <div className="hero-stat">
            <span className="hero-stat-val">{dashboard.activeBreaches || 0}</span>
            <span className="hero-stat-lbl">Active Breaches</span>
          </div>
          <div className="hero-stat">
            <span className="hero-stat-val">{dashboard.accessRevocationCount || 0}</span>
            <span className="hero-stat-lbl">Access At Risk</span>
          </div>
          <div className="hero-stat">
            <span className="hero-stat-val">{dashboard.complianceGaps || 0}</span>
            <span className="hero-stat-lbl">Compliance Gaps</span>
          </div>
        </div>
      </div>
    </div>
  );
}
