import api from './api'

/**
 * Upload a file to backend storage (POST /files/upload, multipart).
 * Returns { storagePath, downloadUrl } — downloadUrl is an HMAC-signed
 * link that works in <a>, <audio> and <img> without auth headers.
 */
export async function uploadToStorage(file, folder, onProgress) {
  const form = new FormData()
  form.append('file', file)
  if (folder) form.append('folder', folder)

  const res = await api.post('/files/upload', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: (e) => {
      if (onProgress && e.total) {
        onProgress(Math.round((e.loaded / e.total) * 100))
      }
    },
  })
  return res.data // { storagePath, downloadUrl }
}

/** Delete a stored file from backend storage by its path */
export async function deleteFromStorage(storagePath) {
  if (!storagePath) return
  try {
    await api.delete('/files/object', { data: { storagePath } })
  } catch (e) {
    console.warn('Storage delete failed (file may already be gone):', e.message)
  }
}

export const fileApi = {
  saveAttachment:        (data)      => api.post('/files/attachments', data),
  getAttachments:        (requestId) => api.get(`/files/attachments/request/${requestId}`),
  getBlockerAttachments: (blockerId) => api.get(`/files/attachments/blocker/${blockerId}`),
  deleteAttachment:      (id)        => api.delete(`/files/attachments/${id}`),
  saveVoice:             (data)      => api.post('/files/voice', data),
  getVoice:              (requestId) => api.get(`/files/voice/request/${requestId}`),
  getBlockerVoice:       (blockerId) => api.get(`/files/voice/blocker/${blockerId}`),
}
