import { useState, useEffect } from 'react'
import { useSearchParams, useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { authApi } from '../../services/api'
import { signInWithPopup } from 'firebase/auth'
import { auth, provider } from '../../services/firebase'
import { Shield, AlertCircle, Mail, Lock, Eye, EyeOff, User, Phone, Building2, Clock } from 'lucide-react'
import styles from './LoginPage.module.css'

export default function InvitePage() {
  const [searchParams] = useSearchParams()
  const urlToken = searchParams.get('token')
  const [code, setCode] = useState('')
  const [submittedCode, setSubmittedCode] = useState('')
  const navigate = useNavigate()
  const { registerWithInvitation, isAuthenticated } = useAuth()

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
    if (isAuthenticated) { navigate('/dashboard'); return }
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
    setSubmittedCode(m ? decodeURIComponent(m[1]) : v)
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

  /* ── Loading / invalid states ─────────────────────────── */
  if (loadingInfo) {
    return (
      <div style={{ display:'flex', alignItems:'center', justifyContent:'center', minHeight:'100vh' }}>
        <div className="spinner" style={{ width:32, height:32 }}/>
      </div>
    )
  }

  /* ── Invitation code entry (when no ?token= in URL) ──── */
  if (!urlToken && !submittedCode) {
    return (
      <div style={{ display:'flex', alignItems:'center', justifyContent:'center', minHeight:'100vh', padding:'2rem' }}>
        <div className={styles.card} style={{ maxWidth:420, width:'100%', padding:'2.5rem' }}>
          <div className={styles.brandMark} style={{ justifyContent:'center', marginBottom:'1.25rem' }}>
            <div className={styles.logoBox}>R</div>
            <h1 className={styles.brandName} style={{ fontSize:'1.3rem' }}>ResolveDesk</h1>
          </div>
          <h2 style={{ textAlign:'center', marginBottom:'.4rem' }}>Enter Invitation Code</h2>
          <p style={{ color:'var(--color-text-muted)', fontSize:'.85rem', textAlign:'center', marginBottom:'1.5rem' }}>
            Paste the invitation code from your ResolveDesk invitation email, or paste the full invitation link.
          </p>
          {inviteError && (
            <div className={styles.errorBox} style={{ marginBottom:'1rem' }}>
              <AlertCircle size={15} style={{ flexShrink:0 }}/>
              <span>{inviteError}</span>
            </div>
          )}
          <form onSubmit={verifyCode} style={{ display:'flex', flexDirection:'column', gap:'.85rem' }}>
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
            <button type="submit" className="btn btn-primary w-full" style={{ justifyContent:'center' }} disabled={!code.trim() || loadingInfo}>
              {loadingInfo ? <><span className="spinner" style={{ width:14, height:14 }}/> Verifying…</> : 'Verify Invitation'}
            </button>
          </form>
          <p className={styles.note} style={{ marginTop:'1.25rem', textAlign:'center' }}>
            <Link to="/login" style={{ color:'var(--color-primary)', fontWeight:600 }}>Back to Sign In</Link>
          </p>
        </div>
      </div>
    )
  }

  if (inviteError) {
    return (
      <div style={{ display:'flex', alignItems:'center', justifyContent:'center', minHeight:'100vh', padding:'2rem', textAlign:'center' }}>
        <div className={styles.card} style={{ maxWidth:420, width:'100%', padding:'2.5rem' }}>
          <Shield size={48} style={{ color:'var(--color-danger)', margin:'0 auto 1rem' }}/>
          <h2>Invalid Invitation</h2>
          <p style={{ color:'var(--color-text-muted)', marginTop:'.5rem', fontSize:'.9rem' }}>{inviteError}</p>
          <p className={styles.note} style={{ marginTop:'1.25rem' }}>
            <Link to="/invite" style={{ color:'var(--color-primary)', fontWeight:600 }}>Try a different code</Link>
            {' · '}
            <Link to="/login" style={{ color:'var(--color-primary)', fontWeight:600 }}>Back to Sign In</Link>
          </p>
        </div>
      </div>
    )
  }

  /* ── Registration form ────────────────────────────────── */
  return (
    <div className={styles.page}>
      <div className={styles.left}>
        <div className={styles.leftContent}>
          <div className={styles.brandMark}>
            <div className={styles.logoBox}>R</div>
            <h1 className={styles.brandName}>ResolveDesk</h1>
          </div>
          <h2 className={styles.tagline}>Accept Your<br/>Invitation</h2>
          <p className={styles.sub}>
            Complete your registration to join {invite.companyName} on ResolveDesk.
          </p>
        </div>
      </div>

      <div className={styles.right}>
        <div className={styles.card}>
          <h2 className={styles.cardTitle}>Join {invite.companyName}</h2>
          <p className={styles.cardSub}>
            You've been invited as <strong>{invite.role?.replace('_',' ')}</strong>
          </p>

          {/* Invitation summary */}
          <div style={{ background:'var(--color-surface-alt, #F8F6EF)', border:'1px solid var(--color-border)', borderRadius:'var(--radius-sm)', padding:'.85rem 1rem', marginBottom:'1.25rem', fontSize:'.83rem' }}>
            <div style={{ display:'flex', alignItems:'center', gap:'.5rem', color:'var(--color-text-muted)', marginBottom:'.35rem' }}>
              <Mail size={13}/> {invite.email}
            </div>
            <div style={{ display:'flex', alignItems:'center', gap:'.5rem', color:'var(--color-text-muted)', marginBottom:'.35rem' }}>
              <Building2 size={13}/> {invite.companyName}
            </div>
            <div style={{ display:'flex', alignItems:'center', gap:'.5rem', color:'var(--color-text-muted)' }}>
              <Clock size={13}/> Expires {new Date(invite.expiresAt).toLocaleDateString()}
            </div>
          </div>

          {error && (
            <div className={styles.errorBox}>
              <AlertCircle size={15} style={{ flexShrink: 0 }}/>
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handlePasswordRegister} style={{ display:'flex', flexDirection:'column', gap:'.85rem' }}>
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <div style={{ position:'relative' }}>
                <User size={15} style={{ position:'absolute', left:'.75rem', top:'50%', transform:'translateY(-50%)', color:'var(--color-text-muted)', pointerEvents:'none' }}/>
                <input className="form-input" style={{ paddingLeft:'2.3rem' }} value={form.fullName} onChange={set('fullName')} required autoComplete="name"/>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Email (invited address)</label>
              <div style={{ position:'relative' }}>
                <Mail size={15} style={{ position:'absolute', left:'.75rem', top:'50%', transform:'translateY(-50%)', color:'var(--color-text-muted)', pointerEvents:'none' }} />
                <input className="form-input" style={{ paddingLeft:'2.3rem', background:'var(--color-surface-alt, #F8F6EF)' }} type="email" value={invite.email} readOnly/>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Phone Number</label>
              <div style={{ position:'relative' }}>
                <Phone size={15} style={{ position:'absolute', left:'.75rem', top:'50%', transform:'translateY(-50%)', color:'var(--color-text-muted)', pointerEvents:'none' }}/>
                <input className="form-input" style={{ paddingLeft:'2.3rem' }} type="tel" placeholder="+1 555 000 0000" value={form.phoneNumber} onChange={set('phoneNumber')} autoComplete="tel"/>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Password</label>
              <div style={{ position:'relative' }}>
                <Lock size={15} style={{ position:'absolute', left:'.75rem', top:'50%', transform:'translateY(-50%)', color:'var(--color-text-muted)', pointerEvents:'none' }}/>
                <input className="form-input" style={{ paddingLeft:'2.3rem', paddingRight:'2.5rem' }} type={showPass ? 'text' : 'password'} placeholder="Min. 8 characters" value={form.password} onChange={set('password')} required minLength={8} autoComplete="new-password"/>
                <button type="button" onClick={() => setShowPass(s => !s)}
                  style={{ position:'absolute', right:'.75rem', top:'50%', transform:'translateY(-50%)', background:'none', border:'none', color:'var(--color-text-muted)', cursor:'pointer', padding:0 }}>
                  {showPass ? <EyeOff size={15}/> : <Eye size={15}/>}
                </button>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Confirm Password</label>
              <div style={{ position:'relative' }}>
                <Lock size={15} style={{ position:'absolute', left:'.75rem', top:'50%', transform:'translateY(-50%)', color:'var(--color-text-muted)', pointerEvents:'none' }}/>
                <input className="form-input" style={{ paddingLeft:'2.3rem' }} type={showPass ? 'text' : 'password'} placeholder="Repeat password" value={form.confirmPassword} onChange={set('confirmPassword')} required autoComplete="new-password"/>
              </div>
            </div>
            <button type="submit" className="btn btn-primary w-full" disabled={busy} style={{ justifyContent:'center', marginTop:'.25rem' }}>
              {busy ? <><span className="spinner" style={{ width:14, height:14 }}/> Creating account…</> : 'Create Account & Join'}
            </button>
          </form>

          <div style={{ display:'flex', alignItems:'center', gap:'.75rem', margin:'.9rem 0' }}>
            <div style={{ flex:1, height:1, background:'var(--color-border)' }}/>
            <span style={{ fontSize:'.78rem', color:'var(--color-text-muted)' }}>or</span>
            <div style={{ flex:1, height:1, background:'var(--color-border)' }}/>
          </div>

          <button className={styles.googleBtn} onClick={handleGoogle} disabled={busy}>
            {busy ? <span className="spinner" style={{ width:18, height:18 }}/> : <GoogleIcon/>}
            {busy ? 'Please wait…' : 'Continue with Google'}
          </button>

          <p className={styles.note} style={{ marginTop:'1rem' }}>
            By registering you agree to ResolveDesk's terms. Your role and company are set by your administrator.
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
