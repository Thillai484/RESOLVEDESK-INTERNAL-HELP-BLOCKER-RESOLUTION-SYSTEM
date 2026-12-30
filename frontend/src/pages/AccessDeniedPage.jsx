import { Link } from 'react-router-dom'
import { ShieldAlert, ArrowLeft } from 'lucide-react'

export default function AccessDeniedPage() {
  return (
    <div className="page-container" style={{ display:'flex', alignItems:'center', justifyContent:'center', minHeight:'60vh' }}>
      <div className="card" style={{ textAlign:'center', maxWidth:420, padding:'3rem 2rem' }}>
        <ShieldAlert size={48} style={{ color:'var(--color-danger)', marginBottom:'1rem' }}/>
        <h1 style={{ fontSize:'1.4rem', fontWeight:700, marginBottom:'.5rem' }}>Access Denied</h1>
        <p style={{ color:'var(--color-text-muted)', fontSize:'.9rem', marginBottom:'1.5rem' }}>
          You don't have permission to view this page. Your role only allows access to modules assigned to it.
        </p>
        <Link to="/dashboard" className="btn btn-primary">
          <ArrowLeft size={15}/> Back to Dashboard
        </Link>
      </div>
    </div>
  )
}
