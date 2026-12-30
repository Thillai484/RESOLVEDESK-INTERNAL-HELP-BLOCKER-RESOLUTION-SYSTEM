import { useNavigate } from 'react-router-dom'

export default function NotFoundPage() {
  const navigate = useNavigate()
  return (
    <div style={{ display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', minHeight:'100vh', gap:'1rem', textAlign:'center', padding:'2rem' }}>
      <div style={{ fontSize:'6rem', fontWeight:800, color:'var(--color-border)', lineHeight:1 }}>404</div>
      <h2 style={{ fontWeight:700, fontSize:'1.4rem' }}>Page Not Found</h2>
      <p style={{ color:'var(--color-text-muted)' }}>The page you're looking for doesn't exist.</p>
      <button className="btn btn-primary" onClick={() => navigate('/dashboard')}>Go to Dashboard</button>
    </div>
  )
}
