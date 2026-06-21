import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
});

export const getVendors = () => api.get('/vendors').then(r => r.data);
export const getVendor = (id) => api.get(`/vendors/${id}`).then(r => r.data);
export const createVendor = (payload) => api.post('/vendors', payload).then(r => r.data);
export const revokeVendorAccess = (id) => api.post(`/vendors/${id}/revoke-access`).then(r => r.data);

export const getExceptions = () => api.get('/exceptions').then(r => r.data);
export const createException = (payload) => api.post('/exceptions', payload).then(r => r.data);
export const revokeException = (id) => api.patch(`/exceptions/${id}/revoke`).then(r => r.data);

export const getDashboard = () => api.get('/dashboard').then(r => r.data);

export default api;
