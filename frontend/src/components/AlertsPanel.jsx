import React from 'react';

export default function AlertsPanel({ alerts = [] }) {
  if (!alerts.length) {
    return (
      <div className="card alerts-panel">
        <div className="card-header">
          <h3 className="card-title">
            <span className="dot" style={{ background: 'var(--green)', boxShadow: '0 0 6px var(--green)' }} />
            Proactive Alerts
          </h3>
        </div>
        <p className="muted" style={{ textAlign: 'center', padding: '2rem 0' }}>
          No active alerts. System nominal.
        </p>
      </div>
    );
  }

  return (
    <div className="card alerts-panel">
      <div className="card-header">
        <h3 className="card-title">
          <span className="dot" style={{ background: 'var(--red)', boxShadow: '0 0 6px var(--red)' }} />
          Proactive Alerts ({alerts.length})
        </h3>
      </div>
      <ul className="alert-list">
        {alerts.map((alert, idx) => (
          <li key={idx} className={`alert-item priority-${alert.priority}`}>
            <span className="alert-icon">
              {alert.priority === 'CRITICAL' ? '🚨' : alert.priority === 'HIGH' ? '🔴' : alert.priority === 'MEDIUM' ? '⚠' : 'ℹ'}
            </span>
            <div className="alert-meta">
              <span className="alert-type">{alert.type.replace(/_/g, ' ')}</span>
              <span className="alert-msg">{alert.message}</span>
            </div>
            {alert.actionRequired && (
              <button className="alert-action-btn">REVIEW</button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
