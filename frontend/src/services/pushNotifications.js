import { messaging, getToken, onMessage } from '../services/firebase'
import { notificationsApi } from '../services/api'

let registered = false

/**
 * Requests notification permission, registers the FCM token with the backend
 * and listens for foreground messages. Safe to call multiple times.
 */
export async function initPushNotifications() {
  if (registered || !messaging || !('Notification' in window)) return
  registered = true

  try {
    const permission = await Notification.requestPermission()
    if (permission !== 'granted') return

    const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY
    await navigator.serviceWorker.register('/firebase-messaging-sw.js')
    const token = await getToken(messaging, {
      vapidKey,
      serviceWorkerRegistration: await navigator.serviceWorker.ready,
    })
    if (token) {
      await notificationsApi.registerToken({ fcmToken: token, deviceType: 'WEB' })
    }

    onMessage(messaging, (payload) => {
      const n = payload.notification || {}
      // Simple in-app toast via browser notification is not possible while focused;
      // surface it through the DOM as a lightweight banner.
      try {
        const el = document.createElement('div')
        el.style.cssText = 'position:fixed;top:1rem;right:1rem;z-index:99999;background:#1e293b;color:#fff;padding:.75rem 1rem;border-radius:8px;font-size:.85rem;box-shadow:0 4px 12px rgba(0,0,0,.3);max-width:320px'
        el.textContent = `${n.title || 'ResolveDesk'}: ${n.body || ''}`
        document.body.appendChild(el)
        setTimeout(() => el.remove(), 6000)
      } catch {}
    })
  } catch (e) {
    console.warn('Push notification setup failed:', e?.message || e)
    registered = false
  }
}
