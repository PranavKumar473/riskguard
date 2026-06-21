import React, { useState } from 'react';
import RiskBadge from './RiskBadge.jsx';
import VendorDetailModal from './VendorDetailModal.jsx';

export default function VendorCard({ vendor, onRevoke }) {
  const [showModal, setShowModal] = useState(false);
  const isHighRisk = vendor.riskLevel === 'HIGH';
  const isMediumRisk = vendor.riskLevel === 'MEDIUM';
  const borderCls = isHighRisk ? 'risk-HIGH' : isMediumRisk ? 'risk-MEDIUM' : 'risk-LOW';
  const contractExpired = new Date(vendor.contractEnd).getTime() < Date.now();

  return (
    <>
      <div className={`vendor-card ${borderCls}`} onClick={() => setShowModal(true)} style={{ cursor: 'pointer' }}>
        <div className="vendor-card-header">
          <div className={`grade-badge ${vendor.securityGrade || 'C'}`}>
            {vendor.securityGrade || 'C'}
          </div>
          <div className="vendor-card-info">
            <div className="vendor-card-name" title={vendor.name}>
              {vendor.name}
            </div>
            <div className="vendor-card-category">{vendor.vendorCategory || 'Vendor'}</div>
          </div>
          <div className="vendor-card-score">
            <span className="score-value" style={{
              color: isHighRisk ? 'var(--red)' : isMediumRisk ? 'var(--amber)' : 'var(--green)'
            }}>
              {vendor.riskScore}
            </span>
            <span className="score-label">RISK</span>
          </div>
        </div>

        <div className="vendor-card-tags">
          <span className={`tag tag-${vendor.dataAccess?.toLowerCase()}`}>
            {vendor.dataAccess}
          </span>
          {(vendor.complianceFrameworks || []).slice(0, 3).map((f) => (
            <span key={f} className="compliance-tag">
              {f}
            </span>
          ))}
          {(vendor.complianceFrameworks || []).length > 3 && (
            <span className="compliance-tag">+{vendor.complianceFrameworks.length - 3}</span>
          )}
        </div>

        <div className="vendor-card-warnings">
          {vendor.breachStatus && (
            <span className="warning-tag danger">⚠ Breach{vendor.lastBreachDate ? ` (${Math.round((Date.now() - new Date(vendor.lastBreachDate).getTime()) / (1000*60*60*24))}d ago)` : ''}</span>
          )}
          {!vendor.breachAcknowledged && vendor.breachStatus && (
            <span className="warning-tag danger">⚠ Unacknowledged</span>
          )}
          {vendor.conflictingCertInfo && (
            <span className="warning-tag conflict">⚡ Cert Conflict</span>
          )}
          {vendor.thirdPartyIncidents > 0 && (
            <span className="warning-tag warning">
              ⚠ {vendor.thirdPartyIncidents} Supply Chain Incident{vendor.thirdPartyIncidents > 1 ? 's' : ''}
            </span>
          )}
          {(vendor.financialHealthScore ?? 75) < 30 && (
            <span className="warning-tag purple">📉 Financial Distress</span>
          )}
          {contractExpired && !vendor.accessRevoked && (
            <span className="warning-tag danger">🔓 Access Not Revoked</span>
          )}
        </div>

        <div className="vendor-card-meta">
          <div className="vendor-meta-item">
            <span className="meta-label">Contract End</span>
            <span className={`meta-value ${contractExpired ? 'expired' : ''}`}>
              {new Date(vendor.contractEnd).toLocaleDateString()}
              {contractExpired && ' ⚠'}
            </span>
          </div>
          <div className="vendor-meta-item">
            <span className="meta-label">Access Revoked</span>
            <span className={`meta-value ${vendor.accessRevoked ? 'good' : contractExpired ? 'expired' : 'ok'}`}>
              {vendor.accessRevoked ? '✓ Yes' : contractExpired ? '✗ NOT REVOKED' : 'Active'}
            </span>
          </div>
          {vendor.certifications?.length > 0 && (
            <div className="vendor-meta-item">
              <span className="meta-label">Certs</span>
              <span className="meta-value">{vendor.certifications.length} on file</span>
            </div>
          )}
          <div className="vendor-meta-item">
            <span className="meta-label">Fin. Health</span>
            <span className={`meta-value ${(vendor.financialHealthScore ?? 75) < 40 ? 'expired' : (vendor.financialHealthScore ?? 75) < 60 ? 'warning' : 'good'}`}>
              {vendor.financialHealthScore ?? 75}/100
            </span>
          </div>
        </div>

        <div className="vendor-card-actions" onClick={e => e.stopPropagation()}>
          {contractExpired && !vendor.accessRevoked && (
            <button className="btn btn-danger" onClick={(e) => { e.stopPropagation(); onRevoke(vendor._id); }}>
              🔓 Revoke Access
            </button>
          )}
          <button className="btn btn-ghost" style={{ marginLeft: 'auto' }} onClick={(e) => { e.stopPropagation(); setShowModal(true); }}>
            Details →
          </button>
        </div>
      </div>

      {showModal && (
        <VendorDetailModal
          vendor={vendor}
          onClose={() => setShowModal(false)}
          onRevoke={(id) => { onRevoke(id); setShowModal(false); }}
        />
      )}
    </>
  );
}
