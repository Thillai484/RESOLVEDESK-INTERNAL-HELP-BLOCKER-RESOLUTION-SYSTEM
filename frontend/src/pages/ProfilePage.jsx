import { useAuth } from '../context/AuthContext'
import { formatDateTime } from '../utils/formatters'
import { Mail, Phone, User, Shield, Building2, Calendar } from 'lucide-react'

export default function ProfilePage() {
  const { profile } = useAuth()
  if (!profile) return null

  return (
    <div className="page-container" style={{ maxWidth:600 }}>
      <h1 className="page-title" style={{ marginBottom:'1.5rem' }}>My Profile</h1>

      <div className="card">
        <div style={{ display:'flex', alignItems:'center', gap:'1.25rem', marginBottom:'1.5rem', paddingBottom:'1.5rem', borderBottom:'1px solid var(--color-border)' }}>
          {profile.avatarUrl ? (
            <img src={profile.avatarUrl} alt="" style={{ width:72, height:72, borderRadius:'50%', objectFit:'cover' }}/>
          ) : (
            <div style={{ width:72, height:72, borderRadius:'50%', background:'var(--color-primary)', color:'#fff', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'1.6rem', fontWeight:700 }}>
              {profile.fullName?.[0]}
            </div>
          )}
          <div>
            <h2 style={{ fontWeight:700, fontSize:'1.2rem' }}>{profile.fullName}</h2>
            <span style={{ background:'var(--color-primary-light)', color:'var(--color-primary)', padding:'2px 10px', borderRadius:999, fontSize:'.78rem', fontWeight:600 }}>
              {profile.role?.replace('_', ' ')}
            </span>
          </div>
        </div>

        {[
          { icon: Mail,     label:'Email',       value: profile.email },
          { icon: Building2,label:'Company',     value: profile.companyName },
          { icon: Shield,   label:'Role',        value: profile.role?.replace('_',' ') },
        ].map(({ icon: Icon, label, value }) => (
          <div key={label} style={{ display:'flex', alignItems:'center', gap:'.85rem', padding:'.65rem 0', borderBottom:'1px solid var(--color-border)' }}>
            <Icon size={17} style={{ color:'var(--color-text-muted)', flexShrink:0 }}/>
            <div>
              <div style={{ fontSize:'.72rem', color:'var(--color-text-muted)', fontWeight:500 }}>{label}</div>
              <div style={{ fontSize:'.9rem', fontWeight:500 }}>{value || '—'}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
