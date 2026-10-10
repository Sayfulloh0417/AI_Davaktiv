// api.js — Barcha API so'rovlar shu yerdan o'tadi
// axios — HTTP so'rovlar uchun eng mashhur JavaScript kutubxonasi
import axios from 'axios';

// Serverimizning manzili — backend port 8000 da ishlaydi
const BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000';

// axios instance — bu "sozlangan tarjimon"
// Har safar yangi so'rov yaratish o'rniga, bir marta sozlab qo'yamiz
const api = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor — har bir so'rovdan OLDIN ishga tushadigan "qo'riqchi"
// Tokenni har safar qo'lda yozmaslik uchun, u avtomatik qo'shiladi
api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Interceptor — har bir javobdan KEYIN ishga tushadigan "nazoratchi"
// Agar token eskirgan bo'lsa (401), foydalanuvchini login sahifasiga yuboradi
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      sessionStorage.removeItem('token');
      sessionStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// ── Autentifikatsiya ────────────────────────────────────────────────────────

export const authAPI = {
  login: (email, password) =>
    api.post('/api/auth/login', { email, password }),
};

// ── Maktablar ───────────────────────────────────────────────────────────────

export const schoolsAPI = {
  getAll: () => api.get('/api/schools/'),
  getOne: (id) => api.get(`/api/schools/${id}`),
  create: (data) => api.post('/api/schools/', data),
  update: (id, data) => api.put(`/api/schools/${id}`, data),
  delete: (id) => api.delete(`/api/schools/${id}`),
};

// ── O'quvchilar ─────────────────────────────────────────────────────────────

export const studentsAPI = {
  getAll: (params) => api.get('/api/students/', { params }),
  getOne: (id) => api.get(`/api/students/${id}`),
  create: (data) => api.post('/api/students/', data),
  update: (id, data) => api.put(`/api/students/${id}`, data),
  delete: (id) => api.delete(`/api/students/${id}`),
  uploadPhoto: (id, file) => {
    // Foto yuklash uchun FormData ishlatamiz — oddiy JSON emas
    const formData = new FormData();
    formData.append('file', file);
    return api.post(`/api/students/${id}/photo`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};

// ── Kirish-Chiqish Jurnali ──────────────────────────────────────────────────

export const attendanceAPI = {
  getToday: (params) => api.get('/api/attendance/today', { params }),
  getSummary: (params) => api.get('/api/attendance/summary/today', { params }),
  getStudentHistory: (studentId, days) =>
    api.get(`/api/attendance/student/${studentId}/history`, { params: { days } }),
};

export default api;