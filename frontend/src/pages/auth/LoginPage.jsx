import { useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { Shield, Users, TrendingUp, AlertTriangle, AlertCircle } from 'lucide-react'
import styles from './LoginPage.module.css'

// Human-readable Firebase error messages
const FIREBASE_ERRORS = {
  'auth/configuration-not-found': 'Google Sign-In is not yet enabled in this project. Please contact your administrator.',
  'auth/popup-closed-by-user':    'Sign-in was cancelled. Please try again.',
  'auth/popup-blocked':           'Pop-up was blocked by your browser. Please allow pop-ups for this site.',
  'auth/network-request-failed':  'Network error. Please check your connection and try again.',
  'auth/too-many-requests':       'Too many attempts. Please wait a moment and try again.',
  'auth/unauthorized-domain':     'This domain is not authorized for Google Sign-In. Contact your administrator.',
  'auth/cancelled-popup-request': 'Sign-in cancelled.',
}

function friendlyError(msg) {
  if (!msg) return null
  for (const [code, friendly] of Object.entries(FIREBASE_ERRORS)) {
    if (msg.includes(code)) return friendly
  }
  // Backend errors (no account found, deactivated, etc.)
  if (msg.includes('No account found') || msg.includes('invitation'))
    return 'No account found. Please contact your administrator to get an invitation.'
  if (msg.includes('deactivated'))
    return 'Your account has been deactivated. Contact your administrator.'
  return msg
}

export default function LoginPage() {
  const { loginWithGoogle, error } = useAuth()
  const [loading, setLoading] = useState(false)

  const handleLogin = async () => {
    setLoading(true)
    try { await loginWithGoogle() }
    catch {}
    finally { setLoading(false) }
  }

  const displayError = friendlyError(error)

  return (
    <div className={styles.page}>
      {/* Left panel */}
      <div className={styles.left}>
        <div className={styles.leftContent}>
          <div className={styles.brandMark}>
            <div className={styles.logoBox}>R</div>
            <h1 className={styles.brandName}>ResolveDesk</h1>
          </div>
          <h2 className={styles.tagline}>
            Your Internal Help &amp;<br/>Blocker Resolution Platform
          </h2>
          <p className={styles.sub}>
            Raise requests, track blockers and monitor your team's performance — all in one place.
          </p>
          <div className={styles.features}>
            {[
              { icon: TicketIcon,   label: 'Smart Request Management' },
              { icon: AlertTriangle, label: 'Blocker Impact Analysis'  },
              { icon: TrendingUp,   label: 'Real-time Analytics'       },
              { icon: Shield,       label: 'Invitation-only Access'    },
              { icon: Users,        label: 'Role-based Dashboards'     },
            ].map(({ icon: Icon, label }) => (
              <div key={label} className={styles.feature}>
                <Icon size={16}/>
                <span>{label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right panel */}
      <div className={styles.right}>
        <div className={styles.card}>
          <h2 className={styles.cardTitle}>Sign In</h2>
          <p className={styles.cardSub}>
            Use your company Google account.<br/>
            Access is limited to invited employees only.
          </p>

          {displayError && (
            <div className={styles.errorBox}>
              <AlertCircle size={15} style={{ flexShrink: 0 }}/>
              <span>{displayError}</span>
            </div>
          )}

          <button
            className={styles.googleBtn}
            onClick={handleLogin}
            disabled={loading}
          >
            {loading ? (
              <span className="spinner" style={{ width: 18, height: 18 }}/>
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
            )}
            {loading ? 'Signing in…' : 'Continue with Google'}
          </button>

          <p className={styles.note}>
            Don't have an account? Contact your administrator to receive an invitation.
          </p>
        </div>
      </div>
    </div>
  )
}

function TicketIcon({ size }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}
         strokeLinecap="round" strokeLinejoin="round" width={size} height={size}>
      <path d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z"/>
    </svg>
  )
}
