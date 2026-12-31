import { useState, useEffect } from 'react'
import { useSearchParams, useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { authApi } from '../../services/api'
import { signInWithPopup } from 'firebase/auth'
import { auth, provider } from '../../services/firebase'
import { Shield, AlertCircle, Mail, Lock, Eye, EyeOff, User, Phone, Building2, BadgeCheck, KeyRound } from 'lucide-react'
import AuthShell from './AuthShell'
import styles from './LoginPage.module.css'

const ROLE_LABEL = { EMPLOYEE: 'Employee', SUPPORT_AGENT: 'Support Agent', MANAGER: 'Manager' }

export default function InvitePage() {
  const [searchParams] = useSearchParams()
  const urlToken = searchParams.get('token')
  const [code, setCode] = useState('')
  const [submittedCode, setSubmittedCode] = useState('')
  const navigate = useNavigate()
  const { registerWithInvitation, isAuthenticated, user, logout } = useAuth()

  // Accept either a raw code or a full invitation link containing ?token=
  const token = urlToken || submittedCode

  const [invite, setInvite] = useState(null)
  const [inviteError, setInviteError] = useState(null)
  const [loadingInfo, setLoadingInfo] = useState(true)
  const [form, setForm] = useState({ fullName:'', phoneNumber:'', password:'', confirmPassword:'' })
  const [showPass, setShowPass] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!token) { setLoadingInfo(false); return }
    setLoadingInfo(true)
    setInviteError(null)
    authApi.invitationInfo(token)
      .then(r => { setInvite(r.data); setForm(f => ({ ...f, fullName: r.data.fullName || '' })) })
      .catch(err => {
        setInviteError(err.response?.data?.message || 'Invalid or expired invitation code.')
        if (!urlToken) setCode('') // let user retry a different code
      })
      .finally(() => setLoadingInfo(false))
  }, [token]) // eslint-disable-line react-hooks/exhaustive-deps

  const verifyCode = (e) => {
    e.preventDefault()
    const v = code.trim()
    if (!v) return
    const m = v.match(/[?&]token=([^&]+)/)
    const nextToken = m ? decodeURIComponent(m[1]) : v
    setLoadingInfo(true)
    setInviteError(null)
    setInvite(null)
    setSubmittedCode(nextToken)
  }

  const resetCodeEntry = () => {
    setCode('')
    setSubmittedCode('')
    setInvite(null)
    setInviteError(null)
    setError(null)
    setLoadingInfo(false)
    navigate('/invite', { replace: true })
  }

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }))

  const handlePasswordRegister = async (e) => {
    e.preventDefault()
    setError(null)
    if (form.password !== form.confirmPassword) { setError('Passwords do not match'); return }
    if (form.password.length < 8) { setError('Password must be at least 8 characters'); return }
    setBusy(true)
    try {
      await registerWithInvitation(token, {
        email: invite.email,
        password: form.password,
        fullName: form.fullName,
        phoneNumber: form.phoneNumber,
      })
      navigate('/dashboard')
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Registration failed')
    } finally { setBusy(false) }
  }

  const handleGoogle = async () => {
    setError(null)
    setBusy(true)
    try {
      const result = await signInWithPopup(auth, provider)
      const idToken = await result.user.getIdToken(true)
      await registerWithInvitation(token, { idToken, phoneNumber: form.phoneNumber })
      navigate('/dashboard')
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Google sign-in failed')
      setBusy(false)
    }
  }

  // Existing-account acceptance: signed-in user whose email matches the invite
  const handleExistingAccept = async () => {
    setError(null)
    setBusy(true)
    try {
      const idToken = await user.getIdToken(true)
      await registerWithInvitation(token, { idToken })
      navigate('/dashboard')
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Could not accept invitation')
      setBusy(false)
    }
  }

  /* ── Loading (also guards the transition frame before useEffect runs) ── */
  if (loadingInfo || (token && !invite && !inviteError)) {
    return (
      <AuthShell kicker="Company Invitation" title="Verifying your invitation">
        <div style={{ display:'flex', justifyContent:'center', padding:'2.5rem 0' }}>
          <div className="spinner" style={{ width:32, height:32 }}/>
        </div>
      </AuthShell>
    )
  }

  /* ── Invitation code entry (when no ?token= in URL) ─────── */
  if (!urlToken && !submittedCode) {
    return (
      <AuthShell
        kicker="Company Invitation"
        title={<>Accept your <em>invitation</em></>}
        subtitle="Paste the secure invitation code from your ResolveDesk email, or paste the full invitation link."
      >
        <h2 className={styles.cardTitle}>Enter Invitation Code</h2>
        <p className={styles.cardSub}>Your company and role will be verified automatically.</p>
        {inviteError && (
          <div className={styles.errorBox}>
            <AlertCircle size={15} style={{ flexShrink:0 }}/>
            <span>{inviteError}</span>
          </div>
        )}
        <form onSubmit={verifyCode} style={{ display:'flex', flexDirection:'column', gap:'.8rem' }}>
          <div className="form-group">
            <label className="form-label">Invitation Code</label>
            <input
              className="form-input"
              placeholder="Paste code or invitation link"
              value={code}
              onChange={e => setCode(e.target.value)}
              autoFocus
              autoComplete="off"
            />
          </div>
          <button type="submit" className="btn btn-primary w-full" style={{ justifyContent:'center', padding:'.78rem 1.2rem' }} disabled={!code.trim()}>
            Verify Invitation
          </button>
        </form>
        <p className={styles.note} style={{ marginTop:'1.1rem' }}>
          <Link to="/login" style={{ color:'#B8860B', fontWeight:600 }}>Back to Sign In</Link>
        </p>
      </AuthShell>
    )
  }

  /* ── Invalid / expired / used invitation ────────────────── */
  if (inviteError) {
    return (
      <AuthShell kicker="Company Invitation" title="Invitation unavailable">
        <div style={{ textAlign:'center', padding:'1rem 0' }}>
          <Shield size={44} style={{ color:'#DC2626', margin:'0 auto 1rem' }}/>
          <h2 className={styles.cardTitle}>Invalid Invitation</h2>
          <p style={{ color:'#64748B', marginTop:'.5rem', fontSize:'.9rem' }}>{inviteError}</p>
          <p className={styles.note} style={{ marginTop:'1.25rem' }}>
            <button type="button" onClick={resetCodeEntry} style={{ background:'none', border:'none', color:'#B8860B', fontWeight:600, cursor:'pointer', padding:0 }}>
              Try a different code
            </button>
            {' · '}
            <Link to="/login" style={{ color:'#B8860B', fontWeight:600 }}>Back to Sign In</Link>
          </p>
        </div>
      </AuthShell>
    )
  }

  /* ── Already signed in ──────────────────────────────────── */
  if (isAuthenticated) {
    const sameEmail = user?.email && invite.email &&
      user.email.toLowerCase() === invite.email.toLowerCase()

    return (
      <AuthShell
        kicker={`Invitation · ${invite.companyName}`}
        title={sameEmail ? <>Accept your <em>invitation</em></> : 'Different account signed in'}
        subtitle={sameEmail
          ? `You're signed in as ${user.email}. Accept the invitation to join ${invite.companyName} as ${ROLE_LABEL[invite.role] || invite.role}.`
          : `This invitation is for ${invite.email}, but you're signed in as ${user.email}. Sign out to continue.`}
      >
        {error && (
          <div className={styles.errorBox} style={{ marginBottom:'1rem' }}>
            <AlertCircle size={15} style={{ flexShrink:0 }}/>
            <span>{error}</span>
          </div>
        )}
        {sameEmail ? (
          <button className="btn btn-primary w-full" style={{ justifyContent:'center', padding:'.78rem 1.2rem' }} onClick={handleExistingAccept} disabled={busy}>
            {busy ? <><span className="spinner" style={{ width:14, height:14 }}/> Accepting…</> : `Accept Invitation as ${ROLE_LABEL[invite.role] || invite.role}`}
          </button>
        ) : (
          <button className="btn btn-primary w-full" style={{ justifyContent:'center', padding:'.78rem 1.2rem' }} onClick={logout}>
            Sign Out &amp; Continue
          </button>
        )}
        <p className={styles.note}>
          Invitation expires {new Date(invite.expiresAt).toLocaleDateString()}.
        </p>
      </AuthShell>
    )
  }

  /* ── Registration form ──────────────────────────────────── */
  return (
    <AuthShell
      kicker={`Invitation · ${invite.companyName}`}
      title={<>Join <em>{invite.companyName}</em></>}
      subtitle={`You've been invited as ${ROLE_LABEL[invite.role] || invite.role}. Complete your details below.`}
    >
      <h2 className={styles.cardTitle}>Complete Registration</h2>
      <p className={styles.cardSub}>Your company and role are set by your administrator and cannot be changed.</p>

      {error && (
        <div className={styles.errorBox}>
          <AlertCircle size={15} style={{ flexShrink: 0 }}/>
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handlePasswordRegister} style={{ display:'flex', flexDirection:'column', gap:'.8rem' }}>
        {/* Verified invitation fields — read only */}
        <div className="form-group">
          <label className="form-label">Invitation Code</label>
          <div style={{ position:'relative' }}>
            <KeyRound size={15} style={{ position:'absolute', left:'.75rem', top:'50%', transform:'translateY(-50%)', color:'#94A3B8', pointerEvents:'none' }}/>
            <input className={`form-input ${styles.readonlyField}`} style={{ paddingLeft:'2.3rem', fontFamily:'monospace', fontSize:'.82rem' }} value={token} readOnly/>
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">Company Name</label>
          <div style={{ position:'relative' }}>
            <Building2 size={15} style={{ position:'absolute', left:'.75rem', top:'50%', transform:'translateY(-50%)', color:'#94A3B8', pointerEvents:'none' }}/>
            <input className={`form-input ${styles.readonlyField}`} style={{ paddingLeft:'2.3rem' }} value={invite.companyName} readOnly/>
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">Assigned Role</label>
          <div style={{ position:'relative' }}>
            <BadgeCheck size={15} style={{ position:'absolute', left:'.75rem', top:'50%', transform:'translateY(-50%)', color:'#94A3B8', pointerEvents:'none' }}/>
            <input className={`form-input ${styles.readonlyField}`} style={{ paddingLeft:'2.3rem' }} value={ROLE_LABEL[invite.role] || invite.role} readOnly/>
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">Email Address</label>
          <div style={{ position:'relative' }}>
            <Mail size={15} style={{ position:'absolute', left:'.75rem', top:'50%', transform:'translateY(-50%)', color:'#94A3B8', pointerEvents:'none' }}/>
            <input className={`form-input ${styles.readonlyField}`} style={{ paddingLeft:'2.3rem' }} type="email" value={invite.email} readOnly/>
          </div>
        </div>

        {/* User-provided fields */}
        <div className="form-group">
          <label className="form-label">Full Name</label>
          <div style={{ position:'relative' }}>
            <User size={15} style={{ position:'absolute', left:'.75rem', top:'50%', transform:'translateY(-50%)', color:'#94A3B8', pointerEvents:'none' }}/>
            <input className="form-input" style={{ paddingLeft:'2.3rem' }} value={form.fullName} onChange={set('fullName')} required autoComplete="name"/>
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">Mobile Number</label>
          <div style={{ position:'relative' }}>
            <Phone size={15} style={{ position:'absolute', left:'.75rem', top:'50%', transform:'translateY(-50%)', color:'#94A3B8', pointerEvents:'none' }}/>
            <input className="form-input" style={{ paddingLeft:'2.3rem' }} type="tel" placeholder="+1 555 000 0000" value={form.phoneNumber} onChange={set('phoneNumber')} autoComplete="tel"/>
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">Create Password</label>
          <div style={{ position:'relative' }}>
            <Lock size={15} style={{ position:'absolute', left:'.75rem', top:'50%', transform:'translateY(-50%)', color:'#94A3B8', pointerEvents:'none' }}/>
            <input className="form-input" style={{ paddingLeft:'2.3rem', paddingRight:'2.5rem' }} type={showPass ? 'text' : 'password'} placeholder="Min. 8 characters" value={form.password} onChange={set('password')} required minLength={8} autoComplete="new-password"/>
            <button type="button" onClick={() => setShowPass(s => !s)}
              style={{ position:'absolute', right:'.75rem', top:'50%', transform:'translateY(-50%)', background:'none', border:'none', color:'#94A3B8', cursor:'pointer', padding:0 }}>
              {showPass ? <EyeOff size={15}/> : <Eye size={15}/>}
            </button>
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">Re-enter Password</label>
          <div style={{ position:'relative' }}>
            <Lock size={15} style={{ position:'absolute', left:'.75rem', top:'50%', transform:'translateY(-50%)', color:'#94A3B8', pointerEvents:'none' }}/>
            <input className="form-input" style={{ paddingLeft:'2.3rem' }} type={showPass ? 'text' : 'password'} placeholder="Repeat password" value={form.confirmPassword} onChange={set('confirmPassword')} required autoComplete="new-password"/>
          </div>
        </div>
        <button type="submit" className="btn btn-primary w-full" disabled={busy} style={{ justifyContent:'center', marginTop:'.2rem', padding:'.78rem 1.2rem' }}>
          {busy ? <><span className="spinner" style={{ width:14, height:14 }}/> Creating account…</> : 'Complete Registration'}
        </button>
      </form>

      <div className={styles.divider}>or</div>

      <button className={styles.googleBtn} onClick={handleGoogle} disabled={busy}>
        {busy ? <span className="spinner" style={{ width:18, height:18 }}/> : <GoogleIcon/>}
        {busy ? 'Please wait…' : 'Continue with Google'}
      </button>
      <p className={styles.note}>
        Google sign-in must use the invited email address ({invite.email}).
        Expires {new Date(invite.expiresAt).toLocaleDateString()}.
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
