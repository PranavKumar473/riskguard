import React, { useEffect, useState } from 'react';
import { getDashboard, revokeVendorAccess } from '../services/api';
import ThreatTicker from '../components/ThreatTicker';
import ComplianceMatrix from '../components/ComplianceMatrix';

const PRIORITY_ORDER = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };

// Pre-incident risk scenarios to surface proactively
const PRE_INCIDENT_SCENARIOS = [
  {
    id: 'terms_change',
    icon: '📝',
    title: 'Vendor Terms Change Risk',
    description: 'Vendors can silently update ToS. If they update data handling terms, your GDPR Art 28 compliance breaks immediately — without you knowing.',
    severity: 'HIGH',
    mitigation: 'Require vendors to notify you 30 days before any terms changes. Include penalty clause in contract.'
  },
  {
    id: 'data_sold',
    icon: '💀',
    title: 'Post-Project Data Sale Risk',
    description: 'When a vendor project ends, your data (PII, Financial) may be retained and sold to competitors unless contractually forbidden and access is immediately revoked.',
    severity: 'CRITICAL',
    mitigation: 'Enforce immediate access revocation on contract end. Require data deletion certificates.'
  },
  {
    id: 'pci_downgrade',
    icon: '💳',
    title: 'Live PCI-DSS Downgrade',
    description: 'A payment processor or vendor in scope for PCI-DSS can lose their certification at any time — your system stays exposed until the next annual audit if you don\'t monitor proactively.',
    severity: 'CRITICAL',
    mitigation: 'Monitor cert expiry of all PCI-DSS vendors in real time. This dashboard flags it 30+ days early.'
  },
  {
    id: 'bankruptcy',
    icon: '📉',
    title: 'Vendor Bankruptcy Data Risk',
    description: 'Financially distressed vendors may sell customer data as an asset in bankruptcy proceedings. Your PII could be acquired by unknown third parties.',
    severity: 'HIGH',
    mitigation: 'Monitor financial health score. Vendors below 30/100 should have data escrow agreements.'
  },
  {
    id: 'supply_chain',
    icon: '🔗',
    title: 'Fourth-Party Risk (Supply Chain)',
    description: 'Your vendor\'s vendors can compromise your data. If Vendor A uses Vendor B who gets breached, your data is exposed — even if Vendor A has perfect security.',
    severity: 'HIGH',
    mitigation: 'Require vendors to disclose their key sub-processors. Track supply chain incidents field.'
  }
];

function TimeAgo({ date }) {
  if (!date) return <span>—</span>;
  const days = Math.round((Date.now() - new Date(date).getTime()) / (1000 * 60 * 60 * 24));
  return <span>{days}d ago</span>;
}

function ContractCountdown({ contractEnd }) {
  if (!contractEnd) return null;
  const ms = new Date(contractEnd).getTime() - Date.now();
  const days = Math.ceil(ms / (1000 * 60 * 60 * 24));
  if (days < 0) return <span style={{ color: 'var(--red)', fontWeight: 700, fontFamily: 'var(--font-mono)', fontSize: '0.75rem' }}>EXPIRED {Math.abs(days)}d ago</span>;
  if (days <= 7) return <span style={{ color: 'var(--red)', fontFamily: 'var(--font-mono)', fontSize: '0.75rem' }}>{days}d left ⚠</span>;
  if (days <= 30) return <span style={{ color: 'var(--amber)', fontFamily: 'var(--font-mono)', fontSize: '0.75rem' }}>{days}d left</span>;
  return <span style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: '0.75rem' }}>{days}d</span>;
}

export default function ThreatIntelligence() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('revocation');
  const [revoking, setRevoking] = useState(null);
  const [showSuccessAlert, setShowSuccessAlert] = useState(false);

  const loadData = (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    getDashboard()
      .then(setData)
      .finally(() => {
        if (showSpinner) setLoading(false);
      });
  };

  useEffect(() => {
    loadData(true);
    // Real-time poll (silent in the background)
    const interval = setInterval(() => loadData(false), 30000);
    return () => clearInterval(interval);
  }, []);

  const handleRevoke = async (id, vendorName) => {
    if (!window.confirm(`Confirm immediate access revocation for "${vendorName}"?\n\nThis will be logged as an access control event.`)) return;
    setRevoking(id);
    try {
      await revokeVendorAccess(id);
      setShowSuccessAlert(true);
      setTimeout(() => setShowSuccessAlert(false), 3000);
      loadData(false);
    } catch (err) {
      alert('Revocation failed');
    } finally {
      setRevoking(null);
    }
  };

  if (loading) return <div className="loading-state"><div className="loading-spinner"></div></div>;
  if (!data) return <div className="empty-state">Failed to load threat intel.</div>;

  const revocationQueue = data.revocationQueue || [];
  const recentBreaches = data.recentBreaches || [];
  const allAlerts = data.alerts || [];
  
  const criticalAlerts = allAlerts.filter(a => a.priority === 'CRITICAL');
  const highAlerts = allAlerts.filter(a => a.priority === 'HIGH');

  const tabs = [
    { id: 'revocation', label: `Access Revocation Queue`, count: revocationQueue.length, color: 'var(--amber)' },
    { id: 'breaches', label: `Active Breaches`, count: recentBreaches.length, color: 'var(--red)' },
    { id: 'pre_incident', label: `Pre-Incident Scenarios`, count: PRE_INCIDENT_SCENARIOS.length, color: 'var(--purple)' },
    { id: 'compliance', label: `Compliance Matrix`, count: null, color: 'var(--cyan)' },
  ];

  return (
    <div className="page threat-page">
      <ThreatTicker alerts={allAlerts} />

      {showSuccessAlert && (
        <div style={{
          position: 'fixed',
          top: '20px',
          right: '20px',
          backgroundColor: '#00ff9f',
          color: '#000',
          padding: '12px 24px',
          borderRadius: '4px',
          fontWeight: 'bold',
          zIndex: 9999,
          boxShadow: '0 4px 12px rgba(0, 255, 159, 0.3)',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          fontFamily: 'var(--font-mono)',
          fontSize: '0.85rem',
          border: '1px solid #00c8ff'
        }}>
          <span style={{ fontSize: '1.1rem' }}>✓</span> Access Revoked
        </div>
      )}

      <div style={{ marginTop: '1.5rem' }}>
        <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <h1 className="page-title">Threat Intel &amp; Response</h1>
            <p className="page-subtitle">Pre-incident monitoring, access control enforcement, and live compliance exposure</p>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            {criticalAlerts.length > 0 && (
              <span style={{
                background: 'var(--red-dim)', border: '1px solid rgba(255,45,85,0.4)',
                color: 'var(--red)', padding: '0.35rem 0.85rem', borderRadius: 999,
                fontFamily: 'var(--font-mono)', fontSize: '0.72rem', fontWeight: 700,
                animation: 'alert-pulse 2s infinite'
              }}>
                🚨 {criticalAlerts.length} CRITICAL
              </span>
            )}
          </div>
        </div>

        {/* TAB NAVIGATION */}
        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', borderBottom: '1px solid var(--border)', paddingBottom: '0' }}>
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                background: activeTab === tab.id ? 'var(--surface-2)' : 'transparent',
                border: activeTab === tab.id ? `1px solid ${tab.color}40` : '1px solid transparent',
                borderBottom: activeTab === tab.id ? '2px solid ' + tab.color : '2px solid transparent',
                color: activeTab === tab.id ? tab.color : 'var(--text-muted)',
                padding: '0.55rem 1rem',
                borderRadius: '8px 8px 0 0',
                cursor: 'pointer',
                fontFamily: 'var(--font-mono)',
                fontSize: '0.78rem',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                transition: 'all 0.15s'
              }}
            >
              {tab.label}
              {tab.count !== null && (
                <span style={{
                  background: activeTab === tab.id ? tab.color : 'var(--surface-3)',
                  color: activeTab === tab.id ? '#000' : 'var(--text-dim)',
                  borderRadius: 999,
                  padding: '0.05rem 0.4rem',
                  fontSize: '0.65rem',
                  fontWeight: 700,
                  minWidth: 18,
                  textAlign: 'center'
                }}>
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* ACCESS REVOCATION QUEUE TAB */}
        {activeTab === 'revocation' && (
          <div>
            <div style={{ background: 'rgba(255,184,0,0.06)', border: '1px solid rgba(255,184,0,0.2)', borderRadius: 'var(--radius)', padding: '0.75rem 1rem', marginBottom: '1.25rem', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              <strong style={{ color: 'var(--amber)' }}>⚠ Data Exfiltration Prevention:</strong> Vendors whose contracts have expired but data access has NOT been confirmed revoked.
              Once a project ends, ex-employees or competitors may use lingering access to exfiltrate sensitive data.
              Revoke access immediately — do not wait.
            </div>

            {revocationQueue.length === 0 ? (
              <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
                <div style={{ fontSize: '2.5rem', marginBottom: '0.75rem' }}>✅</div>
                <div style={{ color: 'var(--green)', fontFamily: 'var(--font-mono)', fontSize: '0.9rem' }}>ACCESS REVOCATION QUEUE CLEAR</div>
                <div className="muted" style={{ fontSize: '0.8rem', marginTop: '0.35rem' }}>All expired vendor contracts have access revoked.</div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {revocationQueue.map(v => (
                  <div key={v._id} className="card" style={{ padding: '1rem 1.25rem', borderLeft: '4px solid var(--amber)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                      <div style={{ fontSize: '1.5rem' }}>🔓</div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text)', marginBottom: '0.2rem' }}>
                          {v.name}
                        </div>
                        <div style={{ display: 'flex', gap: '1rem', fontSize: '0.75rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', flexWrap: 'wrap' }}>
                          <span>{v.category}</span>
                          <span>•</span>
                          <span>Contract expired: {new Date(v.contractEnd).toLocaleDateString()}</span>
                          <span>•</span>
                          <ContractCountdown contractEnd={v.contractEnd} />
                          <span>•</span>
                          <span className={`risk-badge ${v.riskLevel}`}>{v.riskLevel}</span>
                        </div>
                      </div>
                      <button
                        className="btn btn-danger"
                        onClick={() => handleRevoke(v._id, v.name)}
                        disabled={revoking === v._id}
                        style={{ minWidth: 120 }}
                      >
                        {revoking === v._id ? 'REVOKING...' : '🔓 REVOKE NOW'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* BREACHES TAB */}
        {activeTab === 'breaches' && (
          <div>
            <div style={{ background: 'rgba(255,45,85,0.06)', border: '1px solid rgba(255,45,85,0.2)', borderRadius: 'var(--radius)', padding: '0.75rem 1rem', marginBottom: '1.25rem', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              <strong style={{ color: 'var(--red)' }}>🔴 GDPR Art. 33 Exposure:</strong> Vendor breaches may trigger YOUR organization's 72-hour breach notification obligation.
              Do not wait for the vendor to notify you — monitor proactively.
            </div>

            {recentBreaches.length === 0 ? (
              <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
                <div style={{ fontSize: '2.5rem', marginBottom: '0.75rem' }}>🛡</div>
                <div style={{ color: 'var(--green)', fontFamily: 'var(--font-mono)', fontSize: '0.9rem' }}>NO RECENT BREACHES DETECTED</div>
                <div className="muted" style={{ fontSize: '0.8rem', marginTop: '0.35rem' }}>No vendor breaches in the last 90 days.</div>
              </div>
            ) : (
              <div className="threat-feed">
                {recentBreaches.map(v => {
                  const daysAgo = Math.round((Date.now() - new Date(v.lastBreachDate).getTime()) / (1000 * 60 * 60 * 24));
                  const isVeryRecent = daysAgo < 7;
                  return (
                    <div key={v._id} className={`threat-event ${isVeryRecent ? 'CRITICAL' : 'HIGH'}`}>
                      <div className="threat-event-time">{daysAgo}d ago</div>
                      <div className="threat-event-content">
                        <div className="threat-event-title">
                          {v.name} — Confirmed Breach
                        </div>
                        <div className="threat-event-desc">
                          {v.category} vendor. Risk escalated to {v.riskLevel}.
                          {isVeryRecent && ' GDPR 72-hour notification window may apply. Review immediately.'}
                        </div>
                      </div>
                      <span className={`threat-priority-badge ${isVeryRecent ? 'CRITICAL' : 'HIGH'}`}>
                        {isVeryRecent ? 'CRITICAL' : 'HIGH'}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            {/* All active breach alerts */}
            {criticalAlerts.filter(a => a.type.startsWith('BREACH')).length > 0 && (
              <div style={{ marginTop: '1.5rem' }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-dim)', marginBottom: '0.75rem' }}>
                  All Active Breach Alerts
                </div>
                <ul className="alert-list">
                  {allAlerts.filter(a => a.type.startsWith('BREACH')).map((alert, idx) => (
                    <li key={idx} className={`alert-item priority-${alert.priority}`}>
                      <span className="alert-icon">
                        {alert.priority === 'CRITICAL' ? '🚨' : '🔴'}
                      </span>
                      <div className="alert-meta">
                        <span className="alert-type">{alert.type.replace(/_/g, ' ')}</span>
                        <span className="alert-msg">{alert.message}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* PRE-INCIDENT SCENARIOS TAB */}
        {activeTab === 'pre_incident' && (
          <div>
            <div style={{ background: 'rgba(191,95,255,0.06)', border: '1px solid rgba(191,95,255,0.2)', borderRadius: 'var(--radius)', padding: '0.75rem 1rem', marginBottom: '1.25rem', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              <strong style={{ color: 'var(--purple)' }}>🔮 Pre-Incident Detection:</strong> These are risk scenarios that will cause incidents if not addressed proactively.
              The goal of RiskGuard is to address these issues BEFORE they become breaches.
            </div>

            <div className="dashboard-grid">
              {PRE_INCIDENT_SCENARIOS.map(scenario => (
                <div key={scenario.id} className="card" style={{
                  borderLeft: `4px solid ${scenario.severity === 'CRITICAL' ? 'var(--red)' : 'var(--amber)'}`,
                }}>
                  <div className="card-header">
                    <h3 className="card-title">
                      <span>{scenario.icon}</span>
                      {scenario.title}
                    </h3>
                    <span className={`risk-badge ${scenario.severity}`}>{scenario.severity}</span>
                  </div>
                  <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: 1.6, marginBottom: '0.75rem' }}>
                    {scenario.description}
                  </p>
                  <div style={{
                    background: 'rgba(0,200,255,0.05)',
                    border: '1px solid rgba(0,200,255,0.15)',
                    borderRadius: 'var(--radius)',
                    padding: '0.5rem 0.75rem',
                    fontSize: '0.78rem',
                    color: 'var(--cyan)'
                  }}>
                    ✓ Mitigation: {scenario.mitigation}
                  </div>
                </div>
              ))}
            </div>

            {/* Relevant pre-incident alerts from the system */}
            <div style={{ marginTop: '1.5rem' }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-dim)', marginBottom: '0.75rem' }}>
                Live Pre-Incident Alerts ({allAlerts.filter(a => ['FINANCIAL_DISTRESS', 'SUPPLY_CHAIN_INCIDENT', 'CONFLICTING_CERT_INFO', 'HIGH_ML_RISK', 'CONTRACT_EXPIRING_CRITICAL'].includes(a.type)).length} detected)
              </div>
              <ul className="alert-list">
                {allAlerts.filter(a => ['FINANCIAL_DISTRESS', 'SUPPLY_CHAIN_INCIDENT', 'CONFLICTING_CERT_INFO', 'HIGH_ML_RISK', 'CONTRACT_EXPIRING_CRITICAL', 'ACCESS_NOT_REVOKED', 'SECURITY_DOWNGRADE', 'PAYMENT_PROCESSOR_HIGH_RISK'].includes(a.type)).map((alert, idx) => (
                  <li key={idx} className={`alert-item priority-${alert.priority}`}>
                    <span className="alert-icon">
                      {alert.priority === 'CRITICAL' ? '🚨' : alert.priority === 'HIGH' ? '🔴' : '⚠'}
                    </span>
                    <div className="alert-meta">
                      <span className="alert-type">{alert.type.replace(/_/g, ' ')}</span>
                      <span className="alert-msg">{alert.message}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {/* COMPLIANCE MATRIX TAB */}
        {activeTab === 'compliance' && (
          <div>
            <div style={{ background: 'rgba(0,200,255,0.04)', border: '1px solid rgba(0,200,255,0.15)', borderRadius: 'var(--radius)', padding: '0.75rem 1rem', marginBottom: '1.25rem', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              <strong style={{ color: 'var(--cyan)' }}>📋 All Possible Compliance Impacts:</strong> For each framework, this matrix shows how many vendors are in scope, how many are high risk,
              and how many have expired certifications — giving you an instant audit-readiness view.
            </div>

            <div style={{ marginBottom: '1.25rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem', marginBottom: '1.25rem' }}>
                {[
                  { title: 'GDPR Art 28', desc: 'Data processor must have appropriate measures', link: 'All vendors with GDPR scope', icon: '🇪🇺' },
                  { title: 'GDPR Art 33', desc: '72-hour breach notification requirement', link: 'Vendors with active breach status', icon: '⏱' },
                  { title: 'NIST SP 800-53 SA-9', desc: 'Third-party service security requirements', link: 'All external vendors', icon: '🇺🇸' },
                  { title: 'SOX 404', desc: 'Financial reporting control dependencies', link: 'Financial data vendors', icon: '⚖️' },
                  { title: 'PCI-DSS Req 12.8', desc: 'Service provider accountability', link: 'Payment processors', icon: '💳' },
                  { title: 'HIPAA §164.308(b)', desc: 'Business associate agreements', link: 'Healthcare data vendors', icon: '🏥' },
                ].map(item => (
                  <div key={item.title} className="card" style={{ padding: '0.75rem' }}>
                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-start' }}>
                      <span style={{ fontSize: '1.2rem' }}>{item.icon}</span>
                      <div>
                        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--cyan)', fontWeight: 700, marginBottom: '0.2rem' }}>{item.title}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', lineHeight: 1.4 }}>{item.desc}</div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)', marginTop: '0.25rem', fontStyle: 'italic' }}>Scope: {item.link}</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="card">
              <ComplianceMatrix complianceImpact={data.complianceImpact} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
