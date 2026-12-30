import api from './api'
import { storage } from './firebase'
import { ref, uploadBytesResumable, getDownloadURL, deleteObject } from 'firebase/storage'

/** Upload a file to Firebase Storage and return { storagePath, downloadUrl } */
export async function uploadToStorage(file, folder, onProgress) {
  const ext       = file.name.split('.').pop()
  const timestamp = Date.now()
  const path      = `${folder}/${timestamp}_${file.name}`
  const storageRef = ref(storage, path)

  return new Promise((resolve, reject) => {
    const task = uploadBytesResumable(storageRef, file)
    task.on(
      'state_changed',
      snap => {
        if (onProgress) {
          onProgress(Math.round((snap.bytesTransferred / snap.totalBytes) * 100))
        }
      },
      reject,
      async () => {
        const downloadUrl = await getDownloadURL(task.snapshot.ref)
        resolve({ storagePath: path, downloadUrl })
      }
    )
  })
}

/** Delete a file from Firebase Storage by its path */
export async function deleteFromStorage(storagePath) {
  try {
    await deleteObject(ref(storage, storagePath))
  } catch (e) {
    console.warn('Storage delete failed (file may already be gone):', e.message)
  }
}

export const fileApi = {
  saveAttachment:  (data)      => api.post('/files/attachments', data),
  getAttachments:  (requestId) => api.get(`/files/attachments/request/${requestId}`),
  deleteAttachment:(id)        => api.delete(`/files/attachments/${id}`),
  saveVoice:       (data)      => api.post('/files/voice', data),
  getVoice:        (requestId) => api.get(`/files/voice/request/${requestId}`),
}
