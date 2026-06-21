import React, { useEffect, useState } from 'react';
import { getVendors, revokeVendorAccess } from '../services/api.js';
import VendorCard from '../components/VendorCard.jsx';
import AddVendorForm from '../components/AddVendorForm.jsx';
import ThreatTicker from '../components/ThreatTicker.jsx';

export default function Vendors() {
  const [data, setData] = useState({ vendors: [], alerts: [] });
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [showSuccessAlert, setShowSuccessAlert] = useState(false);

  const load = (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    getVendors()
      .then(setData)
      .finally(() => {
        if (showSpinner) setLoading(false);
      });
  };

  useEffect(() => { load(true); }, []);

  const handleRevoke = async (id) => {
    if (!window.confirm('Are you sure you want to log this access as revoked?')) return;
    try {
      await revokeVendorAccess(id);
      setShowSuccessAlert(true);
      setTimeout(() => setShowSuccessAlert(false), 3000);
      load(false);
    } catch (err) {
      alert('Failed to revoke access');
    }
  };

  const categories = ['All', 'Cloud Provider', 'Contractor/Consultant', 'Software Vendor', 'Integration Partner', 'Managed Service Provider', 'Payment Processor', 'HR Platform', 'HIGH RISK'];

  const filtered = data.vendors.filter((v) => {
    if (filter === 'HIGH RISK' && v.riskLevel !== 'HIGH') return false;
    if (filter !== 'All' && filter !== 'HIGH RISK' && v.vendorCategory !== filter) return false;
    if (search && !v.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="page vendors-page">
      <ThreatTicker alerts={data.alerts} />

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
            <h1 className="page-title">Vendor Ecosystem</h1>
            <p className="page-subtitle">Manage supply chain entities and access controls</p>
          </div>
        </div>

        <div className="filter-bar">
          <div className="filter-input-wrap">
            <span className="search-icon">🔍</span>
            <input
              type="text"
              className="filter-input"
              placeholder="Search vendor by name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          {categories.map((cat) => (
            <button
              key={cat}
              className={`filter-chip ${filter === cat ? 'active' : ''} ${cat === 'HIGH RISK' && filter === cat ? 'red' : ''}`}
              onClick={() => setFilter(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="dashboard-grid-3">
          <div style={{ gridColumn: 'span 2' }}>
            {loading ? (
              <div className="loading-state">
                <div className="loading-spinner"></div>
              </div>
            ) : filtered.length === 0 ? (
              <div className="empty-state">No vendors match the criteria.</div>
            ) : (
              <div className="vendor-cards-grid">
                {filtered.map((v) => (
                  <VendorCard key={v._id} vendor={v} onRevoke={handleRevoke} />
                ))}
              </div>
            )}
          </div>
          
          <div>
            <AddVendorForm onCreated={load} />
          </div>
        </div>
      </div>
    </div>
  );
}
