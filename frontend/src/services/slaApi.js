import api from './api'

export const slaApi = {
  getRequestSla: (requestId) => api.get(`/sla/requests/${requestId}`),
  getPolicies:   ()          => api.get('/sla/policies'),
  upsertPolicy:  (data)      => api.put('/sla/policies', data),
}
