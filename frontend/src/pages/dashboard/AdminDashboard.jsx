import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { adminApi } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import {
  Users, Building2, Mail, Clock, ArrowRight,
  UserCheck, Activity, ShieldCheck,
} from 'lucide-react'

const STAT_CARDS = [
  { key:'totalUsers',        label:'Total Users',          icon:Users,     color:'var(--color-primary)' },
  { key:'totalDepartments',  label:'Departments',          icon:Building2, color:'var(--color-accent)' },
  { key:'totalInvitations',  label:'Total Invited',        icon:Mail,      color:'var(--color-warning)' },
  { key:'pendingInvitations',label:'Pending Invitations',  icon:Clock,     color:'var(--color-danger)' },
  { key:'activeUsers',       label:'Active Users',         icon:UserCheck, color:'#16a34a' },
]

export default function AdminDashboard() {
  const { user } = useAuth()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    adminApi.overview()
      .then(r => setData(r.data))
      .catch(() => setData({}))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="page-container"><div style={{ display:'flex', justifyContent:'center', padding:'3rem' }}><div className="spinner" style={{ width:32, height:32 }}/></div></div>

  const d = data || {}
  const co = d.company || {}
  const companyName = co.name || 'Company'
  const companyLogo = co.logoUrl

  return (
    <div className="page-container">
      {/* Welcome header */}
      <div className="page-header" style={{ display:'flex', justifyContent:'space-between', alignItems:'center', flexWrap:'wrap', gap:'1rem' }}>
        <div style={{ display:'flex', alignItems:'center', gap:'1rem' }}>
          {companyLogo ? (
            <img src={companyLogo} alt="logo" style={{ width:52, height:52, borderRadius:12, objectFit:'cover' }}/>
          ) : (
            <div style={{ width:52, height:52, borderRadius:12, background:'var(--color-primary)', color:'#fff', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'1.4rem', fontWeight:800 }}>{companyName[0]}</div>
          )}
          <div>
            <h1 className="page-title">Company Administration</h1>
            <p className="page-subtitle">
              {companyName} · Welcome back, {user?.displayName?.split(' ')[0] || user?.email}
            </p>
          </div>
        </div>
        <span className="badge badge-blue"><ShieldCheck size={12} style={{ marginRight:4 }}/>System Administrator</span>
      </div>

      {/* Stat cards */}
      <div className="stats-grid" style={{ marginBottom:'1.5rem' }}>
        {STAT_CARDS.map(c => (
          <div key={c.key} className="stat-card">
            <div className="stat-card-icon" style={{ color:c.color, background: c.color + '1a' }}><c.icon size={20}/></div>
            <div className="stat-card-body">
              <div className="stat-card-value">{d[c.key] ?? 0}</div>
              <div className="stat-card-label">{c.label}</div>
            </div>
          </div>
        ))}
      </div>

      <div style={{ display:'grid', gridTemplateColumns:'2fr 1fr', gap:'1.25rem' }}>
        {/* Recent company activity */}
        <div>
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'.75rem' }}>
            <h3 style={{ fontWeight:600, fontSize:'.95rem', display:'flex', alignItems:'center', gap:'.4rem' }}>
              <Activity size={15}/> Recent Activity
            </h3>
            <Link to="/admin/audit" className="btn btn-ghost btn-sm" style={{ fontSize:'.8rem' }}>View all</Link>
          </div>
          <div className="card" style={{ padding:0 }}>
            {(d.recentActivities || []).length === 0 ? (
              <div className="empty-state" style={{ padding:'2rem' }}>
                <Activity size={32}/>
                <p>No recent activity</p>
              </div>
            ) : (
              <div style={{ maxHeight:320, overflowY:'auto' }}>
                {d.recentActivities.map((a, idx) => (
                  <div key={idx} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'.7rem 1rem', borderBottom:'1px solid var(--color-border)', fontSize:'.85rem' }}>
                    <div>
                      <div style={{ fontWeight:500 }}>{a.action?.replace(/_/g,' ')}</div>
                      <div style={{ color:'var(--color-text-muted)', fontSize:'.75rem' }}>{a.performedBy || 'System'}{a.entityType ? ` · ${a.entityType}` : ''}{a.details ? ` — ${a.details}` : ''}</div>
                    </div>
                    <div style={{ color:'var(--color-text-muted)', fontSize:'.75rem', whiteSpace:'nowrap' }}>{a.createdAt ? new Date(a.createdAt).toLocaleString() : ''}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Quick actions */}
        <div>
          <h3 style={{ fontWeight:600, fontSize:'.95rem', marginBottom:'.75rem' }}>Quick Actions</h3>
          <div style={{ display:'flex', flexDirection:'column', gap:'.6rem' }}>
            {[
              { to:'/admin/invitations', label:'Invite Employee', icon:Mail },
              { to:'/admin/employees',   label:'Manage Employees', icon:Users },
              { to:'/admin/departments', label:'Departments', icon:Building2 },
              { to:'/admin/company',    label:'Company Profile', icon:Building2 },
            ].map(q => (
              <Link key={q.to} to={q.to} className="card" style={{ display:'flex', alignItems:'center', gap:'.75rem', padding:'.85rem 1rem', textDecoration:'none', color:'inherit' }}>
                <div className="stat-card-icon" style={{ color:'var(--color-primary)', background:'rgba(27,58,107,.08)', width:36, height:36 }}><q.icon size={17}/></div>
                <span style={{ fontWeight:500, fontSize:'.9rem' }}>{q.label}</span>
                <ArrowRight size={14} style={{ marginLeft:'auto', color:'var(--color-text-muted)' }}/>
              </Link>
            ))}
          </div>
        </div>
      </div>

    </div>
  )
}
