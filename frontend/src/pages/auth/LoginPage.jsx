import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth }   from '../../context/AuthContext'
import { auth }      from '../../services/firebase'
import { sendPasswordResetEmail } from 'firebase/auth'
import { AlertCircle, Mail, Lock, Eye, EyeOff, Ticket, Building2 } from 'lucide-react'
import AuthShell from './AuthShell'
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
    <AuthShell
      kicker="Enterprise Support Platform"
      title={<>Welcome back to <em>ResolveDesk</em></>}
      subtitle="Sign in to manage requests, track blockers and resolve workplace issues — securely, in one place."
      footer={
        <>
          <Link to="/invite" className={`${styles.footerBtn} ${styles.footerBtnGold}`}>
            <Ticket size={17}/> Employee / Team Member? Accept Invitation
          </Link>
          <Link to="/register/admin" className={`${styles.footerBtn} ${styles.footerBtnGhost}`}>
            <Building2 size={17}/> Register Your Company as Administrator
          </Link>
        </>
      }
    >
      <h2 className={styles.cardTitle}>Sign In</h2>
      <p className={styles.cardSub}>Access is limited to invited members of your organization.</p>

      {/* Orphaned Firebase session — no ResolveDesk profile */}
      {orphanedSession && (
        <div style={{ background:'rgba(201,168,76,.12)', border:'1px solid #C9A84C', borderRadius:10, padding:'.85rem 1rem', marginBottom:'1.1rem', fontSize:'.83rem', color:'#92400E' }}>
          <div style={{ fontWeight:600, marginBottom:'.25rem' }}>Signed in as {user.email}</div>
          <div style={{ color:'#78716C', marginBottom:'.6rem' }}>
            This account has no ResolveDesk profile. Register your company as administrator, or sign out and use an invited account.
          </div>
          <div style={{ display:'flex', gap:'.6rem' }}>
            <Link to="/register/admin" className="btn btn-primary btn-sm" style={{ flex:1, justifyContent:'center' }}>Register Company</Link>
            <button className="btn btn-secondary btn-sm" onClick={logout}>Sign Out</button>
          </div>
        </div>
      )}

      {displayError && (
        <div className={styles.errorBox}>
          <AlertCircle size={15} style={{ flexShrink: 0 }}/>
          <span>{displayError}</span>
        </div>
      )}

      {/* Option 1 — Google */}
      <button className={styles.googleBtn} onClick={handleGoogle} disabled={busy}>
        {busy
          ? <span className="spinner" style={{ width:18, height:18 }}/>
          : <GoogleIcon/>
        }
        {busy ? 'Signing in…' : 'Continue with Google'}
      </button>

      <div className={styles.divider}>or continue with email</div>

      {/* Option 2 — Email & Password */}
      <form onSubmit={handleEmail} style={{ display:'flex', flexDirection:'column', gap:'.8rem' }}>
        <div className="form-group">
          <label className="form-label">Email</label>
          <div style={{ position:'relative' }}>
            <Mail size={15} style={{ position:'absolute', left:'.75rem', top:'50%', transform:'translateY(-50%)', color:'#94A3B8', pointerEvents:'none' }}/>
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
            <Lock size={15} style={{ position:'absolute', left:'.75rem', top:'50%', transform:'translateY(-50%)', color:'#94A3B8', pointerEvents:'none' }}/>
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
              style={{ position:'absolute', right:'.75rem', top:'50%', transform:'translateY(-50%)', background:'none', border:'none', color:'#94A3B8', cursor:'pointer', padding:0 }}>
              {showPass ? <EyeOff size={15}/> : <Eye size={15}/>}
            </button>
          </div>
        </div>
        {notice && <div className={styles.successBox}>{notice}</div>}
        <button type="submit" className="btn btn-primary w-full" disabled={busy}
                style={{ justifyContent:'center', marginTop:'.2rem', background:'#0A1B33', borderColor:'#0A1B33' }}>
          {busy ? <><span className="spinner" style={{ width:14, height:14 }}/> Signing in…</> : 'Sign In'}
        </button>
        <button type="button" onClick={handleForgot}
                style={{ background:'none', border:'none', color:'#B8860B', fontSize:'.8rem', cursor:'pointer', alignSelf:'flex-end', padding:0, fontWeight:600 }}>
          Forgot password?
        </button>
      </form>

      <p className={styles.note}>
        Secured by Firebase Authentication · Role &amp; company access verified by ResolveDesk
      </p>
    </AuthShell>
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
