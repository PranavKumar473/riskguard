import React, { useState } from 'react';
import { createException } from '../services/api.js';

const emptyForm = { type: 'Admin', reason: '', expiryDate: '', linkedVendor: '' };

export default function ExceptionForm({ vendors = [], onCreated }) {
  const [form, setForm] = useState(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const update = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!form.reason || !form.expiryDate || !form.linkedVendor) {
      setError('Reason, expiry date, and linked vendor are required.');
      return;
    }

    setSubmitting(true);
    try {
      const exception = await createException(form);
      setForm(emptyForm);
      onCreated?.(exception);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create exception.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="card form" onSubmit={handleSubmit}>
      <h3>Add Policy Exception</h3>

      <label>
        Linked vendor
        <select value={form.linkedVendor} onChange={update('linkedVendor')}>
          <option value="">Select a vendor…</option>
          {vendors.map((v) => (
            <option key={v._id} value={v._id}>
              {v.name}
            </option>
          ))}
        </select>
      </label>

      <label>
        Exception type
        <select value={form.type} onChange={update('type')}>
          <option value="Admin">Admin</option>
          <option value="Firewall">Firewall</option>
          <option value="Data">Data</option>
        </select>
      </label>

      <label>
        Reason
        <textarea
          value={form.reason}
          onChange={update('reason')}
          placeholder="Explain why this exception is needed…"
          rows={3}
        />
      </label>

      <label>
        Expiry date
        <input type="date" value={form.expiryDate} onChange={update('expiryDate')} />
      </label>

      {error && <p className="error-text">{error}</p>}

      <button type="submit" disabled={submitting}>
        {submitting ? 'Saving…' : 'Add Exception'}
      </button>
    </form>
  );
}
