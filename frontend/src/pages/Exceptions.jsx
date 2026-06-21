import React, { useEffect, useState } from 'react';
import { getExceptions, createException, getVendors, revokeException } from '../services/api';
import ThreatTicker from '../components/ThreatTicker';

export default function Exceptions() {
  const [exceptions, setExceptions] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [revokingId, setRevokingId] = useState(null);
  const [showSuccessAlert, setShowSuccessAlert] = useState(false);

  const [form, setForm] = useState({ type: 'Admin', reason: '', expiryDate: '', linkedVendor: '' });
  const [submitting, setSubmitting] = useState(false);

  const loadData = async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    try {
      const exRes = await getExceptions();
      const venRes = await getVendors();
      // getExceptions returns { exceptions, alerts, summary }
      setExceptions(exRes.exceptions || []);
      setAlerts(exRes.alerts || venRes.alerts || []);
      setVendors(venRes.vendors || []);
    } catch (err) {
      console.error(err);
    } finally {
      if (showSpinner) setLoading(false);
    }
  };

  useEffect(() => { loadData(true); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await createException(form);
      setForm({ type: 'Admin', reason: '', expiryDate: '', linkedVendor: '' });
      loadData(false);
    } catch (err) {
      alert(err.response?.data?.error || 'Failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRevoke = async (id) => {
    if (!window.confirm('Are you sure you want to revoke this policy exception?')) return;
    setRevokingId(id);
    try {
      await revokeException(id);
      setShowSuccessAlert(true);
      setTimeout(() => setShowSuccessAlert(false), 3000);
      await loadData(false);
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to revoke exception.');
    } finally {
      setRevokingId(null);
    }
  };

  return (
    <div className="page exceptions-page">
      <ThreatTicker alerts={alerts} />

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
        <div className="page-header">
          <h1 className="page-title">Policy Exceptions</h1>
          <p className="page-subtitle">Track and manage deliberate security policy bypasses</p>
        </div>

        <div className="dashboard-grid">
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Active Exceptions</h3>
            </div>
            {loading ? (
              <div className="loading-state"><div className="loading-spinner"></div></div>
            ) : exceptions.length === 0 ? (
              <div className="empty-state">No exceptions on record.</div>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Type</th>
                      <th>Reason</th>
                      <th>Vendor</th>
                      <th>Expiry</th>
                      <th>Risk</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {exceptions.map((ex) => (
                      <tr key={ex._id}>
                        <td>
                          <span className={`tag tag-${ex.type.toLowerCase() === 'admin' ? 'pii' : 'internal'}`}>
                            {ex.type}
                          </span>
                        </td>
                        <td style={{ maxWidth: 200, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {ex.reason}
                        </td>
                        <td>{ex.linkedVendor?.name}</td>
                        <td className={new Date(ex.expiryDate).getTime() < Date.now() ? 'error-text' : ''}>
                          {new Date(ex.expiryDate).toLocaleDateString()}
                          {new Date(ex.expiryDate).getTime() < Date.now() && ' (EXPIRED)'}
                        </td>
                        <td>
                          <span className={`risk-badge ${ex.riskScore >= 40 ? 'HIGH' : 'LOW'}`}>
                            {ex.riskScore}
                          </span>
                        </td>
                        <td>
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={() => handleRevoke(ex._id)}
                            disabled={revokingId === ex._id}
                            style={{
                              padding: '4px 10px',
                              fontSize: '0.75rem',
                              whiteSpace: 'nowrap',
                              backgroundColor: '#a31d1d',
                              borderColor: '#7a1414',
                              color: '#fff',
                              borderRadius: '4px',
                              cursor: 'pointer'
                            }}
                          >
                            {revokingId === ex._id ? 'REVOKING...' : 'REVOKE'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <form className="card form" onSubmit={handleSubmit} style={{ alignSelf: 'start' }}>
            <div className="card-header">
              <h3 className="card-title">Grant Exception</h3>
            </div>

            <div className="form-group">
              <label className="form-label">Vendor</label>
              <select 
                className="form-select" 
                value={form.linkedVendor} 
                onChange={(e) => setForm({ ...form, linkedVendor: e.target.value })} 
                required
              >
                <option value="">Select a vendor</option>
                {vendors.map(v => <option key={v._id} value={v._id}>{v.name}</option>)}
              </select>
            </div>

            <div className="field-row">
              <div className="form-group">
                <label className="form-label">Type</label>
                <select 
                  className="form-select" 
                  value={form.type} 
                  onChange={(e) => setForm({ ...form, type: e.target.value })}
                >
                  <option value="Admin">Admin Access</option>
                  <option value="Firewall">Firewall Bypass</option>
                  <option value="Data">Data Retention</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Expiry Date</label>
                <input 
                  className="form-input" 
                  type="date" 
                  value={form.expiryDate} 
                  onChange={(e) => setForm({ ...form, expiryDate: e.target.value })} 
                  required 
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Business Justification</label>
              <textarea 
                className="form-textarea" 
                value={form.reason} 
                onChange={(e) => setForm({ ...form, reason: e.target.value })} 
                required 
                placeholder="Why is this exception necessary?"
              />
            </div>

            <button className="form-btn" type="submit" disabled={submitting} style={{ marginTop: '0.5rem' }}>
              {submitting ? 'PROCESSING...' : 'AUTHORIZE EXCEPTION'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
