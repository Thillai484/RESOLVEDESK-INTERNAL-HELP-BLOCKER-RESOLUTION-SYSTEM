import { useState, useEffect } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { Shield } from 'lucide-react'

export default function InvitePage() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')
  const navigate = useNavigate()
  const { registerWithInvitation, error, isAuthenticated } = useAuth()
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (isAuthenticated) navigate('/dashboard')
  }, [isAuthenticated, navigate])

  const handle = async () => {
    if (!token) return
    setLoading(true)
    try {
      await registerWithInvitation(token)
      navigate('/dashboard')
    } catch {}
    finally { setLoading(false) }
  }

  if (!token) return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'center', minHeight:'100vh', padding:'2rem', textAlign:'center' }}>
      <div>
        <Shield size={48} style={{ color:'var(--color-danger)', marginBottom:'1rem' }}/>
        <h2>Invalid Invitation Link</h2>
        <p style={{ color:'var(--color-text-muted)', marginTop:'.5rem' }}>This invitation link is missing or invalid.</p>
      </div>
    </div>
  )

  return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'center', minHeight:'100vh', padding:'2rem' }}>
      <div className="card" style={{ maxWidth:420, width:'100%', textAlign:'center', padding:'2.5rem' }}>
        <div style={{ width:56, height:56, borderRadius:12, background:'var(--color-primary)', color:'#fff', display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 1.5rem', fontSize:'1.4rem', fontWeight:800 }}>R</div>
        <h2 style={{ marginBottom:'.5rem' }}>You're Invited</h2>
        <p style={{ color:'var(--color-text-muted)', marginBottom:'2rem', fontSize:'.9rem', lineHeight:1.6 }}>
          Sign in with your company Google account to accept this invitation and join ResolveDesk.
        </p>

        {error && (
          <div style={{ background:'#FEF2F2', border:'1px solid #FECACA', color:'#DC2626', borderRadius:'var(--radius-sm)', padding:'.75rem 1rem', marginBottom:'1.25rem', fontSize:'.85rem' }}>
            {error}
          </div>
        )}

        <button
          className="btn btn-primary w-full"
          onClick={handle}
          disabled={loading}
          style={{ justifyContent:'center' }}
        >
          {loading ? <span className="spinner" style={{width:16,height:16}}/> : null}
          {loading ? 'Signing in…' : 'Accept Invitation with Google'}
        </button>
      </div>
    </div>
  )
}
