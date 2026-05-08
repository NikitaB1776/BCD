import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  login: (email, password) => api.post('/auth/login', { email, password }),
  register: (data) => api.post('/auth/register', data),
  logout: () => api.post('/auth/logout'),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/profile', data),
  updatePassword: (data) => api.put('/auth/password', data),
};

// Predictions API
export const predictionsAPI = {
  predictImage: (formData) =>
    api.post('/predictions/image', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  predictTabular: (data) => api.post('/predictions/tabular', data),
  predictMultimodal: (formData) =>
    api.post('/predictions/multimodal', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  getHistory: (params) => api.get('/predictions/history', { params }),
  getById: (id) => api.get(`/predictions/${id}`),
  verify: (id, data) => api.put(`/predictions/${id}/verify`, data),
  getStats: (params) => api.get('/predictions/stats', { params }),
  delete: (id) => api.delete(`/predictions/${id}`),
  addNotes: (id, data) => api.put(`/predictions/${id}/notes`, data),
  downloadReport: (id) => api.get(`/predictions/${id}/report`, { responseType: 'blob' }),
};

// Patients API
export const patientsAPI = {
  getAll: (params) => api.get('/patients', { params }),
  getById: (id) => api.get(`/patients/${id}`),
  create: (data) => api.post('/patients', data),
  update: (id, data) => api.put(`/patients/${id}`, data),
  delete: (id) => api.delete(`/patients/${id}`),
  search: (query) => api.get('/patients/search', { params: { q: query } }),
  getPredictions: (id, params) => api.get(`/patients/${id}/predictions`, { params }),
};

// Availability API
export const availabilityAPI = {
  getMyAvailability: (params) => api.get('/availability/me', { params }),
  getDoctorAvailability: (doctorId, params) => api.get(`/availability/doctor/${doctorId}`, { params }),
  getAvailableDoctors: (params) => api.get('/availability/doctors', { params }),
  create: (data) => api.post('/availability', data),
  update: (id, data) => api.put(`/availability/${id}`, data),
  delete: (id) => api.delete(`/availability/${id}`),
  createRecurring: (data) => api.post('/availability/recurring', data),
};

// Appointments API
export const appointmentsAPI = {
  create: (data) => api.post('/appointments', data),
  getPatientAppointments: (params) => api.get('/appointments/my', { params }),
  getMyAppointments: (params) => api.get('/appointments/my', { params }),
  getDoctorAppointments: (params) => api.get('/appointments/doctor', { params }),
  getPendingAppointments: () => api.get('/appointments/pending'),
  getById: (id) => api.get(`/appointments/${id}`),
  update: (id, data) => api.put(`/appointments/${id}`, data),
  cancel: (id, data) => api.put(`/appointments/${id}/cancel`, data),
  complete: (id, data) => api.put(`/appointments/${id}/complete`, data),
  getAll: (params) => api.get('/appointments/all', { params }),
  getStats: () => api.get('/appointments/stats'),
};

// Admin API
export const adminAPI = {
  getUsers: (params) => api.get('/admin/users', { params }),
  getUserById: (id) => api.get(`/admin/users/${id}`),
  createUser: (data) => api.post('/admin/users', data),
  updateUser: (id, data) => api.put(`/admin/users/${id}`, data),
  deleteUser: (id) => api.delete(`/admin/users/${id}`),
  getPendingDoctors: () => api.get('/admin/doctors/pending'),
  approveDoctor: (id) => api.put(`/admin/doctors/${id}/approve`),
  rejectDoctor: (id, data) => api.put(`/admin/doctors/${id}/reject`, data),
  getHealth: () => api.get('/admin/health'),
};

// Chat API
export const chatsAPI = {
  requestChat: (data) => api.post('/chats/requests', data),
  getPatientRequests: (params) => api.get('/chats/requests', { params }),
  getDoctorRequests: (params) => api.get('/chats/requests/doctor', { params }),
  acceptRequest: (id) => api.put(`/chats/requests/${id}/accept`),
  rejectRequest: (id) => api.put(`/chats/requests/${id}/reject`),
  getThreads: () => api.get('/chats/threads'),
  getMessages: (id) => api.get(`/chats/${id}/messages`),
  sendMessage: (id, data) => api.post(`/chats/${id}/messages`, data),
};

export default api;
