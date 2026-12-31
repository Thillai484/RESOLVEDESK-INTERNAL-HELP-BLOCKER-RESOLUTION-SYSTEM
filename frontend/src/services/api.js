import axios from 'axios'
import { auth } from './firebase'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  headers: { 'Content-Type': 'application/json' },
})

// Attach Firebase ID token to authenticated requests (skip public onboarding routes)
api.interceptors.request.use(async (config) => {
  const url = config.url || ''
  const isPublicAuth = url === '/auth/verify'
    || url === '/auth/register'
    || url === '/auth/register-company'
    || url.startsWith('/auth/invitation/')
  if (!isPublicAuth && auth.currentUser) {
    const token = await auth.currentUser.getIdToken()
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Global error handler
api.interceptors.response.use(
  res => res,
  err => {
    // Only redirect to login on 401 if this is NOT the auth/verify call
    // (avoids redirect loops during initial login)
    const url = err.config?.url || ''
    if (err.response?.status === 401 && !url.includes('/auth/')) {
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

// ── Auth ─────────────────────────────────────────────────────────────────────
export const authApi = {
  verify:   (idToken) => api.post('/auth/verify', { idToken }),
  register: (data) => api.post('/auth/register', data),
  registerCompany: (data) => api.post('/auth/register-company', data),
  invitationInfo: (token) => api.get(`/auth/invitation/${token}`),
  me:       () => api.get('/auth/me'),
  updateProfile: (data) => api.patch('/auth/profile', data),
}

// ── Dashboard ─────────────────────────────────────────────────────────────────
export const dashboardApi = {
  getStats: () => api.get('/dashboard/stats'),
}

// ── Requests ─────────────────────────────────────────────────────────────────
export const requestsApi = {
  create:        (data)             => api.post('/requests', data),
  list:          (params)           => api.get('/requests', { params }),
  getById:       (id)               => api.get(`/requests/${id}`),
  updateStatus:  (id, data)         => api.patch(`/requests/${id}/status`, data),
  assign:        (id, data)         => api.patch(`/requests/${id}/assign`, data),
  addComment:    (id, data)         => api.post(`/requests/${id}/comments`, data),
  getComments:   (id)               => api.get(`/requests/${id}/comments`),
  getTimeline:   (id)               => api.get(`/requests/${id}/timeline`),
}

// ── Directory (any authenticated user) ────────────────────────────────────────
export const directoryApi = {
  agents:           ()   => api.get('/directory/agents'),
  assignable:       ()   => api.get('/directory/assignable'),
  resolvers:        ()   => api.get('/directory/resolvers'),
  myDepartments:    ()   => api.get('/directory/my-departments'),
  departmentMembers:(id) => api.get('/directory/department-members', { params: { departmentId: id } }),
}

// ── Categories ────────────────────────────────────────────────────────────────
export const categoriesApi = {
  list: () => api.get('/categories'),
}

// ── Blockers ──────────────────────────────────────────────────────────────────
export const blockersApi = {
  create:         (data)   => api.post('/blockers', data),
  list:           (params) => api.get('/blockers', { params }),
  getById:        (id)     => api.get(`/blockers/${id}`),
  updateStatus:   (id, status, resolutionAmount) => api.patch(`/blockers/${id}/status`, {
    status,
    ...(resolutionAmount != null && resolutionAmount !== '' ? { resolutionAmount } : {}),
  }),
  impactAnalysis: ()       => api.get('/blockers/impact-analysis'),
}

// ── Notifications ─────────────────────────────────────────────────────────────
export const notificationsApi = {
  list:           (params) => api.get('/notifications', { params }),
  unreadCount:    ()       => api.get('/notifications/unread-count'),
  markAllRead:    ()       => api.post('/notifications/mark-all-read'),
  markRead:       (id)     => api.post(`/notifications/${id}/read`),
  registerToken:  (data)   => api.post('/notifications/register-token', data),
}

// ── Admin ─────────────────────────────────────────────────────────────────────
export const adminApi = {
  overview:       ()     => api.get('/admin/overview'),
  company: {
    get:    ()     => api.get('/admin/company'),
    update: (data) => api.patch('/admin/company', data),
  },
  invitations: {
    list:   (params) => api.get('/admin/invitations', { params }),
    invite: (data)   => api.post('/admin/invitations', data),
    revoke: (id)     => api.delete(`/admin/invitations/${id}`),
    resend: (id)     => api.post(`/admin/invitations/${id}/resend`),
  },
  employees: {
    list:         (params) => api.get('/admin/employees', { params }),
    update:       (id, data) => api.patch(`/admin/employees/${id}`, data),
    toggleActive: (id)       => api.patch(`/admin/employees/${id}/toggle-active`),
  },
  departments: {
    list:       ()       => api.get('/admin/departments'),
    create:     (data)   => api.post('/admin/departments', data),
    update:     (id, d)  => api.put(`/admin/departments/${id}`, d),
    deactivate: (id)     => api.delete(`/admin/departments/${id}`),
  },
  auditLogs: (params) => api.get('/admin/audit-logs', { params }),
}

export default api
