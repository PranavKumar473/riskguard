import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, NavLink, Navigate } from 'react-router-dom';
import Dashboard from './pages/Dashboard.jsx';
import Vendors from './pages/Vendors.jsx';
import Exceptions from './pages/Exceptions.jsx';
import ThreatIntelligence from './pages/ThreatIntelligence.jsx';
import { getDashboard } from './services/api.js';

export default function App() {
  const [criticalCount, setCriticalCount] = useState(0);
  const [backendStatus, setBackendStatus] = useState('CONNECTING');

  useEffect(() => {
    const fetchStatus = () => {
      getDashboard()
        .then(data => {
          setBackendStatus('ONLINE');
          const critical = (data.alerts || []).filter(a => a.priority === 'CRITICAL').length;
          setCriticalCount(critical);
        })
        .catch(() => setBackendStatus('OFFLINE'));
    };
    fetchStatus();
    const interval = setInterval(fetchStatus, 30000);
    return () => clearInterval(interval);
  }, []);

  return (
    <BrowserRouter>
      <div className="app-shell">
        <aside className="sidebar">
          <div className="sidebar-brand">
            <div className="brand-logo">RG</div>
            <div className="brand-text">
              <span className="brand-name">RiskGuard</span>
              <span className="brand-tagline">Threat Intel Platform</span>
            </div>
          </div>

          <nav className="sidebar-nav">
            <div className="nav-section-label">Core Systems</div>
            
            <NavLink to="/dashboard" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">⎈</span>
              Command Center
            </NavLink>

            <NavLink to="/intel" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">⚡</span>
              Threat Intel
              {criticalCount > 0 && (
                <span className="nav-badge">{criticalCount}</span>
              )}
            </NavLink>

            <div className="nav-section-label" style={{ marginTop: '0.5rem' }}>Ecosystem</div>
            
            <NavLink to="/vendors" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">⛬</span>
              Vendor Matrix
            </NavLink>

            <NavLink to="/exceptions" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">⚿</span>
              Policy Exceptions
            </NavLink>
          </nav>

          <div className="sidebar-status">
            <div style={{ fontSize: '0.62rem', fontFamily: 'var(--font-mono)', color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '0.35rem' }}>
              System Status
            </div>
            <div className="status-row">
              <div className={`status-dot ${backendStatus === 'OFFLINE' ? 'offline' : ''}`}></div>
              <span>API: {backendStatus}</span>
            </div>
            <div className="status-row">
              <div className="status-dot"></div>
              <span>ML Engine: ONLINE</span>
            </div>
            <div className="status-row">
              <div className="status-dot" style={{ background: 'var(--cyan)', boxShadow: '0 0 6px var(--cyan)' }}></div>
              <span>Live Monitoring: ACTIVE</span>
            </div>
            {criticalCount > 0 && (
              <div style={{
                marginTop: '0.5rem',
                padding: '0.35rem 0.6rem',
                background: 'var(--red-dim)',
                border: '1px solid rgba(255,45,85,0.3)',
                borderRadius: 6,
                fontFamily: 'var(--font-mono)',
                fontSize: '0.65rem',
                color: 'var(--red)',
                fontWeight: 700,
                animation: 'alert-pulse 2s infinite'
              }}>
                🚨 {criticalCount} CRITICAL ISSUE{criticalCount > 1 ? 'S' : ''}
              </div>
            )}
          </div>
        </aside>

        <main className="main-content">
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/intel" element={<ThreatIntelligence />} />
            <Route path="/vendors" element={<Vendors />} />
            <Route path="/exceptions" element={<Exceptions />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
