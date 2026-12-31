import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { AlertCircle, Mail, Lock, Eye, EyeOff, User, Phone, Building2 } from 'lucide-react'
import AuthShell from './AuthShell'
import styles from './LoginPage.module.css'

export default function AdminRegisterPage() {
  const { registerCompany, clearError } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({
    fullName: '', email: '', phoneNumber: '',
    password: '', confirmPassword: '', companyName: '',
  })
  const [showPass, setShowPass] = useState(false)
  const [busy, setBusy] = useState(false)
  const [localError, setLocalError] = useState(null)
  const [done, setDone] = useState(false)

  useEffect(() => { clearError?.() }, [clearError])

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }))

  const formatApiError = (err, fallback) => {
    const valErrs = err.response?.data?.validationErrors
    if (valErrs && Object.keys(valErrs).length) {
      return Object.entries(valErrs).map(([k, v]) => `${k}: ${v}`).join(' · ')
    }
    return err.response?.data?.message || err.message || fallback
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLocalError(null)
    if (form.password !== form.confirmPassword) {
      setLocalError('Passwords do not match'); return
    }
    if (form.password.length < 8) {
      setLocalError('Password must be at least 8 characters'); return
    }
    setBusy(true)
    try {
      await registerCompany(form)
      setDone(true)
      setTimeout(() => navigate('/dashboard'), 1200)
    } catch (err) {
      setLocalError(formatApiError(err, 'Registration failed'))
    } finally { setBusy(false) }
  }

  const handleGoogle = async () => {
    setLocalError(null)
    if (!form.companyName.trim()) {
      setLocalError('Enter your company name first, then continue with Google.'); return
    }
    setBusy(true)
    try {
      await registerCompany({ useGoogle: true, companyName: form.companyName, phoneNumber: form.phoneNumber })
      setDone(true)
      setTimeout(() => navigate('/dashboard'), 1200)
    } catch (err) {
      setLocalError(formatApiError(err, 'Google sign-up failed'))
    } finally { setBusy(false) }
  }

  const displayError = localError

  return (
    <AuthShell
      kicker="Company Onboarding"
      title={<>Register your <em>company</em></>}
      subtitle="Create your organization and become its System Administrator. Departments, request categories and SLA policies are provisioned automatically."
    >
      <h2 className={styles.cardTitle}>Administrator Registration</h2>
      <p className={styles.cardSub}>Exactly one administrator per company. You'll manage the entire workspace.</p>

      {done && (
        <div className={styles.successBox}>
          Registration successful! Redirecting to your dashboard…
        </div>
      )}
      {displayError && !done && (
        <div className={styles.errorBox}>
          <AlertCircle size={15} style={{ flexShrink: 0 }}/>
          <span>{displayError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} style={{ display:'flex', flexDirection:'column', gap:'.8rem' }}>
        <div className="form-group">
          <label className="form-label">Full Name</label>
          <div style={{ position:'relative' }}>
            <User size={15} style={{ position:'absolute', left:'.75rem', top:'50%', transform:'translateY(-50%)', color:'#94A3B8', pointerEvents:'none' }}/>
            <input className="form-input" style={{ paddingLeft:'2.3rem' }} placeholder="Your full name" value={form.fullName} onChange={set('fullName')} required autoComplete="name"/>
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">Company Name</label>
          <div style={{ position:'relative' }}>
            <Building2 size={15} style={{ position:'absolute', left:'.75rem', top:'50%', transform:'translateY(-50%)', color:'#94A3B8', pointerEvents:'none' }}/>
            <input className="form-input" style={{ paddingLeft:'2.3rem' }} placeholder="Acme Corporation" value={form.companyName} onChange={set('companyName')} required/>
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">Email Address</label>
          <div style={{ position:'relative' }}>
            <Mail size={15} style={{ position:'absolute', left:'.75rem', top:'50%', transform:'translateY(-50%)', color:'#94A3B8', pointerEvents:'none' }}/>
            <input className="form-input" style={{ paddingLeft:'2.3rem' }} type="email" placeholder="you@company.com" value={form.email} onChange={set('email')} required autoComplete="email"/>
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
          <label className="form-label">Password</label>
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
          {busy ? <><span className="spinner" style={{ width:14, height:14 }}/> Creating account…</> : 'Create Company Account'}
        </button>
      </form>

      <div className={styles.divider}>or</div>

      <button className={styles.googleBtn} onClick={handleGoogle} disabled={busy}>
        {busy ? <span className="spinner" style={{ width:18, height:18 }}/> : <GoogleIcon/>}
        {busy ? 'Please wait…' : 'Sign up with Google'}
      </button>
      <p className={styles.note}>
        Google sign-up requires your company name above. Already registered?{' '}
        <Link to="/login" style={{ color:'#B8860B', fontWeight:600 }}>Sign In</Link>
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
