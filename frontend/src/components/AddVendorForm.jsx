import React, { useState } from 'react';
import { createVendor } from '../services/api.js';

const emptyForm = {
  name: '',
  vendorCategory: 'Software Vendor',
  dataAccess: 'Internal',
  dataAccessScope: '',
  contractEnd: '',
  breachStatus: false,
  thirdPartyIncidents: 0,
  financialHealthScore: 75,
  certName: '',
  certExpiry: '',
  ndaSigned: false,
  dataProtectionCompliant: false,
  slaDefined: false,
  isStationaryVendor: false,
  businessImpact: 'LOW',
  contractClause: ''
};

export default function AddVendorForm({ onCreated }) {
  const [form, setForm] = useState(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const update = (field) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [field]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!form.name || !form.contractEnd) {
      setError('Name and contract end date are required.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: form.name,
        vendorCategory: form.vendorCategory,
        dataAccess: form.dataAccess,
        dataAccessScope: form.dataAccessScope,
        contractEnd: form.contractEnd,
        breachStatus: form.breachStatus,
        thirdPartyIncidents: parseInt(form.thirdPartyIncidents, 10) || 0,
        financialHealthScore: parseInt(form.financialHealthScore, 10) || 75,
        certifications:
          form.certName && form.certExpiry
            ? [{ name: form.certName, expiryDate: form.certExpiry, isVerified: true }]
            : [],
        ndaSigned: form.ndaSigned,
        dataProtectionCompliant: form.dataProtectionCompliant,
        slaDefined: form.slaDefined,
        isStationaryVendor: form.isStationaryVendor,
        businessImpact: form.businessImpact,
        contractClause: form.contractClause
      };
      const vendor = await createVendor(payload);
      setForm(emptyForm);
      onCreated?.(vendor);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to onboard vendor.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="card form" onSubmit={handleSubmit}>
      <div className="card-header" style={{ marginBottom: '0.5rem' }}>
        <h3 className="card-title">Onboard Vendor</h3>
      </div>

      <div className="field-row">
        <div className="form-group">
          <label className="form-label">Vendor name</label>
          <input className="form-input" value={form.name} onChange={update('name')} placeholder="CyberDyne Systems" />
        </div>
        <div className="form-group">
          <label className="form-label">Category</label>
          <select className="form-select" value={form.vendorCategory} onChange={update('vendorCategory')}>
            <option value="Cloud Provider">Cloud Provider</option>
            <option value="Contractor/Consultant">Contractor/Consultant</option>
            <option value="Software Vendor">Software Vendor</option>
            <option value="Integration Partner">Integration Partner</option>
            <option value="Managed Service Provider">Managed Service Provider</option>
            <option value="Payment Processor">Payment Processor</option>
            <option value="HR Platform">HR Platform</option>
            <option value="Other">Other</option>
          </select>
        </div>
      </div>

      <div className="field-row">
        <div className="form-group">
          <label className="form-label">Data access level</label>
          <select className="form-select" value={form.dataAccess} onChange={update('dataAccess')}>
            <option value="Internal">Internal</option>
            <option value="Financial">Financial</option>
            <option value="PII">PII</option>
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Business Impact</label>
          <select className="form-select" value={form.businessImpact} onChange={update('businessImpact')}>
            <option value="LOW">LOW</option>
            <option value="MEDIUM">MEDIUM</option>
            <option value="HIGH">HIGH</option>
          </select>
        </div>
      </div>

      <div className="field-row">
        <div className="form-group">
          <label className="form-label">Contract End</label>
          <input className="form-input" type="date" value={form.contractEnd} onChange={update('contractEnd')} />
        </div>
        <div className="form-group">
          <label className="form-label">Financial Health (0-100)</label>
          <input className="form-input" type="number" min="0" max="100" value={form.financialHealthScore} onChange={update('financialHealthScore')} />
        </div>
      </div>

      <div className="form-group">
        <label className="form-label">Data Access Scope (description)</label>
        <textarea className="form-textarea" value={form.dataAccessScope} onChange={update('dataAccessScope')} placeholder="Describe what systems and data they have access to..." style={{ height: '60px' }} />
      </div>

      <div className="field-row">
        <div className="form-group">
          <label className="form-label">Third-party Incidents</label>
          <input className="form-input" type="number" min="0" value={form.thirdPartyIncidents} onChange={update('thirdPartyIncidents')} />
        </div>
        <div className="form-group">
          <label className="form-label">Primary Certification</label>
          <input className="form-input" value={form.certName} onChange={update('certName')} placeholder="e.g. SOC2" />
        </div>
      </div>

      <div className="field-row">
        <div className="form-group">
          <label className="form-label">Certification Expiry</label>
          <input className="form-input" type="date" value={form.certExpiry} onChange={update('certExpiry')} />
        </div>
      </div>

      <div className="compliance-section" style={{ margin: '0.75rem 0', padding: '0.75rem', border: '1px solid #222', borderRadius: '4px', backgroundColor: '#090909' }}>
        <label className="form-label" style={{ display: 'block', marginBottom: '0.5rem', color: '#888', textTransform: 'uppercase', fontSize: '0.75rem', letterSpacing: '0.05em' }}>Compliance & Risk Flags</label>
        
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem 1rem' }}>
          <label className="checkbox-row" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0, fontSize: '0.85rem' }}>
            <input type="checkbox" checked={form.ndaSigned} onChange={update('ndaSigned')} />
            NDA Signed
          </label>
          <label className="checkbox-row" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0, fontSize: '0.85rem' }}>
            <input type="checkbox" checked={form.dataProtectionCompliant} onChange={update('dataProtectionCompliant')} />
            Data Protection Compliant
          </label>
          <label className="checkbox-row" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0, fontSize: '0.85rem' }}>
            <input type="checkbox" checked={form.slaDefined} onChange={update('slaDefined')} />
            SLA Defined
          </label>
          <label className="checkbox-row" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0, fontSize: '0.85rem' }}>
            <input type="checkbox" checked={form.isStationaryVendor} onChange={update('isStationaryVendor')} />
            Stationary Vendor
          </label>
          <label className="checkbox-row" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0, fontSize: '0.85rem', gridColumn: 'span 2' }}>
            <input type="checkbox" checked={form.breachStatus} onChange={update('breachStatus')} />
            Vendor has experienced a known breach
          </label>
        </div>
      </div>

      <div className="form-group">
        <label className="form-label">Contract Clause / Description</label>
        <textarea className="form-textarea" value={form.contractClause} onChange={update('contractClause')} placeholder="Describe specific liability clauses or compliance constraints..." style={{ height: '60px' }} />
      </div>

      {error && <p className="error-text">{error}</p>}

      <button className="form-btn" type="submit" disabled={submitting} style={{ marginTop: '0.5rem' }}>
        {submitting ? 'EXECUTING...' : 'INITIATE ONBOARDING'}
      </button>
    </form>
  );
}
