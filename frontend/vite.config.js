import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

function buildServiceWorkerSource(env) {
  return `// Auto-generated from VITE_FIREBASE_* environment variables.
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js')
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js')

firebase.initializeApp({
  apiKey:            ${JSON.stringify(env.VITE_FIREBASE_API_KEY || '')},
  authDomain:        ${JSON.stringify(env.VITE_FIREBASE_AUTH_DOMAIN || '')},
  projectId:         ${JSON.stringify(env.VITE_FIREBASE_PROJECT_ID || '')},
  storageBucket:     ${JSON.stringify(env.VITE_FIREBASE_STORAGE_BUCKET || '')},
  messagingSenderId: ${JSON.stringify(env.VITE_FIREBASE_MESSAGING_SENDER_ID || '')},
  appId:             ${JSON.stringify(env.VITE_FIREBASE_APP_ID || '')},
})

const messaging = firebase.messaging()

messaging.onBackgroundMessage((payload) => {
  const n = payload.notification || {}
  self.registration.showNotification(n.title || 'ResolveDesk', {
    body:  n.body || '',
    icon:  '/favicon.svg',
    data:  payload.data || {},
  })
})
`
}

function firebaseMessagingSwPlugin(env) {
  const source = buildServiceWorkerSource(env)
  return {
    name: 'firebase-messaging-sw',
    configureServer(server) {
      server.middlewares.use('/firebase-messaging-sw.js', (_req, res) => {
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8')
        res.end(source)
      })
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'firebase-messaging-sw.js',
        source,
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  return {
    plugins: [react(), firebaseMessagingSwPlugin(env)],
    server: {
      port: 5173,
      proxy: {
        '/api': {
          target: 'http://localhost:8080',
          changeOrigin: true,
        },
      },
    },
  }
})
