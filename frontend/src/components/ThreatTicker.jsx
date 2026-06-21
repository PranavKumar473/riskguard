import React from 'react';

export default function ThreatTicker({ alerts = [] }) {
  // Only show MEDIUM, HIGH, and CRITICAL in the ticker
  const tickerAlerts = alerts.filter((a) =>
    ['MEDIUM', 'HIGH', 'CRITICAL'].includes(a.priority)
  );

  if (tickerAlerts.length === 0) {
    return (
      <div className="threat-ticker">
        <div className="ticker-label">SOC STATUS</div>
        <div className="ticker-divider" />
        <div className="ticker-item info">SYSTEM NOMINAL — NO ACTIVE THREATS</div>
      </div>
    );
  }

  // Duplicate items slightly so CSS marquee is seamless
  const displayItems = [...tickerAlerts, ...tickerAlerts, ...tickerAlerts];

  return (
    <div className="threat-ticker">
      <div className="ticker-label">LIVE FEED</div>
      <div className="ticker-divider" />
      <div className="ticker-track">
        <div className="ticker-inner">
          {displayItems.map((alert, idx) => {
            const cls =
              alert.priority === 'CRITICAL'
                ? 'critical'
                : alert.priority === 'HIGH'
                ? 'high'
                : '';
            return (
              <div key={idx} className={`ticker-item ${cls}`}>
                [{new Date().toLocaleTimeString()}] {alert.message}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
