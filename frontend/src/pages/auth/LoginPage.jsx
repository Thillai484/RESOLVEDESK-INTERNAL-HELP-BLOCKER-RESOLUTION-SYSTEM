import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth }   from '../../context/AuthContext'
import { authApi }   from '../../services/api'
import { auth }      from '../../services/firebase'
import { sendPasswordResetEmail } from 'firebase/auth'
import { AlertCircle, Shield, Users, TrendingUp, AlertTriangle, Mail, Lock, Eye, EyeOff } from 'lucide-react'
import styles from './LoginPage.module.css'

const FIREBASE_ERRORS = {
  'auth/configuration-not-found':  'Google Sign-In is not configured. Contact your administrator.',
  'auth/popup-closed-by-user':     'Sign-in was cancelled.',
  'auth/popup-blocked':            'Pop-up blocked. Please allow pop-ups for this site.',
  'auth/network-request-failed':   'Network error. Check your connection.',
  'auth/too-many-requests':        'Too many attempts. Please wait and try again.',
  'auth/wrong-password':           'Incorrect password.',
  'auth/user-not-found':           'No account found with this email.',
  'auth/invalid-email':            'Invalid email address.',
  'auth/invalid-credential':       'Incorrect email or password.',
  'auth/user-disabled':            'This account has been disabled.',
}

function friendly(msg) {
  if (!msg) return null
  for (const [code, text] of Object.entries(FIREBASE_ERRORS)) {
    if (msg.includes(code)) return text
  }
  if (msg.includes('No account found') || msg.includes('invitation'))
    return 'No account found. Contact your administrator for an invitation.'
  if (msg.includes('deactivated'))
    return 'Your account has been deactivated.'
  if (msg.includes('403') || msg.includes('status code 403'))
    return 'This account is not registered in ResolveDesk yet — register your company or use an invited account.'
  return msg
}

export default function LoginPage() {
  const { loginWithGoogle, loginWithEmail, error, loading: authLoading, user, profile, logout } = useAuth()
  const [tab,      setTab]      = useState('google')   // 'google' | 'email'
  const [email,    setEmail]    = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [busy,     setBusy]     = useState(false)
  const [notice,   setNotice]   = useState(null)

  const displayError = friendly(error)
  const orphanedSession = !!user && !profile && !authLoading

  const handleGoogle = async () => {
    setBusy(true)
    try { await loginWithGoogle() } catch {}
    finally { setBusy(false) }
  }

  const handleEmail = async (e) => {
    e.preventDefault()
    if (!email || !password) return
    setBusy(true)
    try { await loginWithEmail(email, password) } catch {}
    finally { setBusy(false) }
  }

  const handleForgot = async () => {
    if (!email) { setNotice('Enter your email address first, then click Forgot password.'); return }
    try {
      await sendPasswordResetEmail(auth, email)
      setNotice(`Password reset link sent to ${email}. Check your inbox.`)
    } catch (err) {
      setNotice(err.message || 'Could not send reset email.')
    }
  }

  return (
    <div className={styles.page}>
      {/* ── Left branding panel ───────────────────────── */}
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
              { Icon: TicketIcon,    label: 'Smart Request Management' },
              { Icon: AlertTriangle, label: 'Blocker Impact Analysis'  },
              { Icon: TrendingUp,    label: 'Real-time Analytics'      },
              { Icon: Shield,        label: 'Invitation-only Access'   },
              { Icon: Users,         label: 'Role-based Dashboards'    },
            ].map(({ Icon, label }) => (
              <div key={label} className={styles.feature}>
                <Icon size={16}/><span>{label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Right sign-in panel ───────────────────────── */}
      <div className={styles.right}>
        <div className={styles.card}>
          <h2 className={styles.cardTitle}>Sign In</h2>
          <p className={styles.cardSub}>Access is limited to invited employees only.</p>

          {/* Orphaned Firebase session — no ResolveDesk profile */}
          {orphanedSession && (
            <div style={{ background:'rgba(201,168,76,.12)', border:'1px solid var(--color-accent)', borderRadius:'var(--radius-sm)', padding:'.85rem 1rem', marginBottom:'1.25rem', fontSize:'.83rem' }}>
              <div style={{ fontWeight:600, marginBottom:'.25rem' }}>Signed in as {user.email}</div>
              <div style={{ color:'var(--color-text-muted)', marginBottom:'.6rem' }}>
                This account has no ResolveDesk profile. Register your company as administrator, or sign out and use an invited account.
              </div>
              <div style={{ display:'flex', gap:'.6rem' }}>
                <Link to="/register/admin" className="btn btn-primary btn-sm" style={{ flex:1, justifyContent:'center' }}>Register Company</Link>
                <button className="btn btn-secondary btn-sm" onClick={logout}>Sign Out</button>
              </div>
            </div>
          )}

          {/* Error banner */}
          {displayError && (
            <div className={styles.errorBox}>
              <AlertCircle size={15} style={{ flexShrink: 0 }}/>
              <span>{displayError}</span>
            </div>
          )}

          {/* Tab switcher */}
          <div style={{ display:'flex', gap:0, marginBottom:'1.25rem', border:'1px solid var(--color-border)', borderRadius:'var(--radius-sm)', overflow:'hidden' }}>
            {['google','email'].map(t => (
              <button key={t} onClick={() => setTab(t)}
                style={{
                  flex:1, padding:'.55rem', border:'none', cursor:'pointer',
                  fontSize:'.85rem', fontWeight: tab===t ? 600 : 400,
                  background: tab===t ? 'var(--color-primary)' : 'transparent',
                  color: tab===t ? '#fff' : 'var(--color-text-muted)',
                  transition:'var(--transition)',
                }}>
                {t === 'google' ? 'Google' : 'Email & Password'}
              </button>
            ))}
          </div>

          {/* Google tab */}
          {tab === 'google' && (
            <button className={styles.googleBtn} onClick={handleGoogle} disabled={busy}>
              {busy
                ? <span className="spinner" style={{ width:18, height:18 }}/>
                : <GoogleIcon/>
              }
              {busy ? 'Signing in…' : 'Continue with Google'}
            </button>
          )}

          {/* Email tab */}
          {tab === 'email' && (
            <form onSubmit={handleEmail} style={{ display:'flex', flexDirection:'column', gap:'.85rem' }}>
              <div className="form-group">
                <label className="form-label">Email</label>
                <div style={{ position:'relative' }}>
                  <Mail size={15} style={{ position:'absolute', left:'.75rem', top:'50%', transform:'translateY(-50%)', color:'var(--color-text-muted)', pointerEvents:'none' }}/>
                  <input
                    className="form-input"
                    style={{ paddingLeft:'2.3rem' }}
                    type="email"
                    placeholder="you@company.com"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    required
                    autoComplete="email"
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Password</label>
                <div style={{ position:'relative' }}>
                  <Lock size={15} style={{ position:'absolute', left:'.75rem', top:'50%', transform:'translateY(-50%)', color:'var(--color-text-muted)', pointerEvents:'none' }}/>
                  <input
                    className="form-input"
                    style={{ paddingLeft:'2.3rem', paddingRight:'2.5rem' }}
                    type={showPass ? 'text' : 'password'}
                    placeholder="••••••••"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    required
                    autoComplete="current-password"
                  />
                  <button type="button" onClick={() => setShowPass(s => !s)}
                    style={{ position:'absolute', right:'.75rem', top:'50%', transform:'translateY(-50%)', background:'none', border:'none', color:'var(--color-text-muted)', cursor:'pointer', padding:0 }}>
                    {showPass ? <EyeOff size={15}/> : <Eye size={15}/>}
                  </button>
                </div>
              </div>
              {notice && (
                <div style={{ background:'#F0FDF4', border:'1px solid #BBF7D0', color:'#15803D', borderRadius:'var(--radius-sm)', padding:'.65rem .85rem', fontSize:'.82rem' }}>
                  {notice}
                </div>
              )}
              <button type="submit" className="btn btn-primary w-full" disabled={busy}
                      style={{ justifyContent:'center', marginTop:'.25rem' }}>
                {busy ? <><span className="spinner" style={{ width:14, height:14 }}/> Signing in…</> : 'Sign In'}
              </button>
              <button type="button" onClick={handleForgot}
                      style={{ background:'none', border:'none', color:'var(--color-primary)', fontSize:'.8rem', cursor:'pointer', alignSelf:'flex-end', padding:0 }}>
                Forgot password?
              </button>
            </form>
          )}

          <p className={styles.note}>
            Employee? Use the invitation link sent to your email.
          </p>
          <p className={styles.note} style={{ marginTop:'.35rem' }}>
            Registering a company? <Link to="/register/admin" style={{ color:'var(--color-primary)', fontWeight:600 }}>Register as Company Administrator</Link>
          </p>
        </div>
      </div>
    </div>
  )
}

function GoogleIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
    </svg>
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
