import React from 'react';
import RiskBadge from './RiskBadge.jsx';

export default function VendorTable({ vendors = [] }) {
  if (!vendors.length) {
    return <p className="muted">No vendors yet. Add one to get started.</p>;
  }

  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Data Access</th>
            <th>Breach</th>
            <th>Contract End</th>
            <th>Certifications</th>
            <th>Risk</th>
          </tr>
        </thead>
        <tbody>
          {vendors.map((v) => (
            <tr key={v._id}>
              <td>{v.name}</td>
              <td>
                <span className={`tag tag-${v.dataAccess?.toLowerCase()}`}>
                  {v.dataAccess}
                </span>
              </td>
              <td>{v.breachStatus ? '⚠️ Yes' : 'No'}</td>
              <td>{new Date(v.contractEnd).toLocaleDateString()}</td>
              <td>
                {(v.certifications || [])
                  .map((c) => `${c.name} (${new Date(c.expiryDate).toLocaleDateString()})`)
                  .join(', ') || '—'}
              </td>
              <td>
                <RiskBadge level={v.riskLevel} score={v.riskScore} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
