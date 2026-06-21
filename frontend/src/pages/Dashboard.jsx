import React, { useEffect, useState } from 'react';
import { getDashboard } from '../services/api';
import SecurityGauge from '../components/SecurityGauge';
import AlertsPanel from '../components/AlertsPanel';
import ThreatTicker from '../components/ThreatTicker';
import {
  Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, PieChart, Pie, Cell, Legend
} from 'recharts';

const GRADE_COLORS = { A: '#00ff9f', B: '#00c8ff', C: '#ffb800', D: '#ff8c42', F: '#ff2d55' };

const CUSTOM_TOOLTIP = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div style={{
        background: 'var(--surface-2)',
        border: '1px solid var(--border)',
        borderRadius: 8,
        padding: '0.65rem 0.9rem',
        fontFamily: 'var(--font-mono)',
        fontSize: '0.78rem'
      }}>
        <div style={{ color: 'var(--text)', marginBottom: '0.35rem', fontWeight: 600 }}>{label}</div>
        {payload.map(p => (
          <div key={p.name} style={{ color: p.fill }}>{p.name}: {p.value}</div>
        ))}
      </div>
    );
  }
  return null;
};

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);

  const loadData = () => {
    getDashboard()
      .then(d => { setData(d); setLastUpdated(new Date()); })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
    // Real-time polling every 30s for proactive threat detection
    const interval = setInterval(loadData, 30000);
    return () => clearInterval(interval);
  }, []);

  if (loading) return (
    <div className="loading-state">
      <div className="loading-spinner"></div>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', color: 'var(--cyan)' }}>
        INITIALIZING SOC COMMAND CENTER...
      </div>
    </div>
  );

  if (!data) return <div className="empty-state">Failed to load intel. Check backend connection.</div>;

  const categoryArray = Object.entries(data.vendorsByCategory || {}).map(([name, stats]) => ({
    name: name.replace(' Provider', '').replace('/Consultant', ''),
    HIGH: stats.high || 0,
    MEDIUM: stats.medium || 0,
    LOW: stats.low || 0
  }));

  const gradeData = Object.entries(data.gradeDistribution || {})
    .filter(([, v]) => v > 0)
    .map(([grade, count]) => ({ grade, count }));

  const criticalAlerts = (data.alerts || []).filter(a => a.priority === 'CRITICAL').length;
  const highAlerts = (data.alerts || []).filter(a => a.priority === 'HIGH').length;

  return (
    <div className="page dashboard">
      <ThreatTicker alerts={data.alerts} />

      <div style={{ marginTop: '1.5rem' }}>
        <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <h1 className="page-title">Command Center</h1>
            <p className="page-subtitle">Real-time risk intelligence — auto-refreshes every 30s</p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: '0.72rem', fontFamily: 'var(--font-mono)', color: 'var(--text-dim)' }}>
            {criticalAlerts > 0 && (
              <span style={{
                background: 'var(--red-dim)',
                border: '1px solid rgba(255,45,85,0.4)',
                color: 'var(--red)',
                padding: '0.25rem 0.65rem',
                borderRadius: 999,
                fontWeight: 700,
                animation: 'alert-pulse 2s infinite'
              }}>
                {criticalAlerts} CRITICAL
              </span>
            )}
            {highAlerts > 0 && (
              <span style={{
                background: 'var(--amber-dim)',
                border: '1px solid rgba(255,184,0,0.4)',
                color: 'var(--amber)',
                padding: '0.25rem 0.65rem',
                borderRadius: 999,
                fontWeight: 700
              }}>
                {highAlerts} HIGH
              </span>
            )}
            {lastUpdated && (
              <span>Last sync: {lastUpdated.toLocaleTimeString()}</span>
            )}
          </div>
        </div>

        <SecurityGauge dashboard={data} />

        <div className="stat-grid">
          <div className="stat-card tone-info">
            <span className="stat-label">Total Vendors</span>
            <span className="stat-value">{data.totalVendors}</span>
          </div>
          <div className="stat-card tone-critical">
            <span className="stat-label">High Risk</span>
            <span className="stat-value">{data.highRiskVendors}</span>
          </div>
          <div className="stat-card tone-amber">
            <span className="stat-label">Medium Risk</span>
            <span className="stat-value">{data.mediumRiskVendors}</span>
          </div>
          <div className="stat-card tone-high">
            <span className="stat-label">Active Breaches</span>
            <span className="stat-value">{data.activeBreaches || 0}</span>
          </div>
          <div className="stat-card tone-purple">
            <span className="stat-label">Revocation Queue</span>
            <span className="stat-value">{data.accessRevocationCount || 0}</span>
          </div>
          <div className="stat-card tone-medium">
            <span className="stat-label">Compliance Gaps</span>
            <span className="stat-value">{data.complianceGaps || 0}</span>
          </div>
        </div>

        {/* PROACTIVE ALERT BANNER — shown if any CRITICAL alerts */}
        {criticalAlerts > 0 && (
          <div style={{
            background: 'rgba(255,45,85,0.08)',
            border: '1px solid rgba(255,45,85,0.3)',
            borderLeft: '4px solid var(--red)',
            borderRadius: 'var(--radius)',
            padding: '1rem 1.25rem',
            marginBottom: '1.5rem',
            animation: 'alert-pulse 3s infinite'
          }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--red)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '0.5rem' }}>
              🚨 {criticalAlerts} Critical Issue{criticalAlerts > 1 ? 's' : ''} Require Immediate Action
            </div>
            {(data.alerts || []).filter(a => a.priority === 'CRITICAL').slice(0, 3).map((a, i) => (
              <div key={i} style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '0.3rem' }}>
                • {a.message}
              </div>
            ))}
          </div>
        )}

        <div className="dashboard-grid">
          {/* RADAR CHART */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Risk Profile by Category</h3>
            </div>
            <div style={{ width: '100%', height: 300 }}>
              <ResponsiveContainer>
                <RadarChart cx="50%" cy="50%" outerRadius="70%" data={data.categoryRiskRadar}>
                  <PolarGrid stroke="var(--border)" />
                  <PolarAngleAxis dataKey="category" tick={{ fill: 'var(--text-muted)', fontSize: 11, fontFamily: 'var(--font-mono)' }} />
                  <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: 'var(--text-dim)', fontSize: 9 }} />
                  <Radar name="Risk Score" dataKey="riskScore" stroke="var(--cyan)" fill="var(--cyan)" fillOpacity={0.35} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* ALERTS PANEL */}
          <AlertsPanel alerts={data.alerts} />

          {/* VENDOR DISTRIBUTION BAR CHART */}
          <div className="card span-2">
            <div className="card-header">
              <h3 className="card-title">Vendor Risk Distribution by Category</h3>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--text-dim)' }}>
                ■ <span style={{ color: 'var(--red)' }}>HIGH</span> &nbsp;
                ■ <span style={{ color: 'var(--amber)' }}>MEDIUM</span> &nbsp;
                ■ <span style={{ color: 'var(--green)' }}>LOW</span>
              </span>
            </div>
            <div style={{ width: '100%', height: 260 }}>
              <ResponsiveContainer>
                <BarChart data={categoryArray} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="name" stroke="var(--text-dim)" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                  <YAxis stroke="var(--text-dim)" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                  <Tooltip content={<CUSTOM_TOOLTIP />} />
                  <Bar dataKey="HIGH" stackId="a" fill="var(--red)" radius={[0,0,0,0]} />
                  <Bar dataKey="MEDIUM" stackId="a" fill="var(--amber)" />
                  <Bar dataKey="LOW" stackId="a" fill="var(--green)" radius={[4,4,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* SECURITY GRADE PIE CHART */}
          {gradeData.length > 0 && (
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Security Grade Distribution</h3>
              </div>
              <div style={{ width: '100%', height: 240 }}>
                <ResponsiveContainer>
                  <PieChart>
                    <Pie data={gradeData} dataKey="count" nameKey="grade" cx="50%" cy="50%" outerRadius={90} label={({ grade, count }) => `${grade}: ${count}`}>
                      {gradeData.map(({ grade }) => (
                        <Cell key={grade} fill={GRADE_COLORS[grade] || '#888'} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ background: 'var(--surface-2)', borderColor: 'var(--border)', fontFamily: 'var(--font-mono)', fontSize: '0.78rem' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* COMPLIANCE GAP SUMMARY */}
          <div className={`card ${gradeData.length > 0 ? '' : 'span-2'}`}>
            <div className="card-header">
              <h3 className="card-title">Compliance Framework Exposure</h3>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {Object.entries(data.complianceImpact || {}).filter(([, v]) => v.totalVendors > 0).map(([fw, v]) => (
                <div key={fw} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.5rem 0', borderBottom: '1px solid var(--border)' }}>
                  <span className="compliance-tag" style={{ minWidth: 70 }}>{fw}</span>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', height: 6, borderRadius: 3, overflow: 'hidden', gap: 1 }}>
                      <div style={{ flex: v.highRisk, background: 'var(--red)', borderRadius: 3 }} />
                      <div style={{ flex: v.mediumRisk, background: 'var(--amber)' }} />
                      <div style={{ flex: v.totalVendors - v.highRisk - v.mediumRisk, background: 'var(--green)', borderRadius: 3 }} />
                    </div>
                  </div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', display: 'flex', gap: '0.5rem' }}>
                    <span style={{ color: 'var(--red)' }}>{v.highRisk}H</span>
                    <span style={{ color: 'var(--amber)' }}>{v.mediumRisk}M</span>
                    {v.expiredCerts > 0 && <span style={{ color: 'var(--red)', fontWeight: 700 }}>⚠{v.expiredCerts} exp.cert</span>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
