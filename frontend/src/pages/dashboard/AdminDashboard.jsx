import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { adminApi } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import DashboardShell from '../../components/dashboard/DashboardShell'
import styles from './AdminDashboard.module.css'
import { Users, Building2, Mail, Clock, ArrowRight, UserCheck, Activity } from 'lucide-react'

const STAT_CARDS = [
  { key:'totalUsers',        label:'Total Users',          icon:Users,     color:'#4F46E5' },
  { key:'totalDepartments',  label:'Departments',          icon:Building2, color:'#C9A84C' },
  { key:'totalInvitations',  label:'Total Invited',        icon:Mail,      color:'#F59E0B' },
  { key:'pendingInvitations',label:'Pending Invitations',  icon:Clock,     color:'#EF4444' },
  { key:'activeUsers',       label:'Active Users',         icon:UserCheck, color:'#16A34A' },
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

  const quickActions = [
    { to:'/admin/invitations', label:'Invite Employee', icon:Mail },
    { to:'/admin/employees',   label:'Manage Employees', icon:Users },
    { to:'/admin/departments', label:'Departments', icon:Building2 },
    { to:'/admin/company',    label:'Company Profile', icon:Building2 },
  ]

  return (
    <DashboardShell
      title={companyName}
      subtitle={`Welcome back, ${user?.displayName?.split(' ')[0] || user?.email}`}
      roleBadge="ADMIN"
      actions={quickActions.map(q => (
        <Link key={q.to} to={q.to} className={styles.actionLink}>
          <div className={styles.actionIcon}><q.icon size={16}/></div>
          <span>{q.label}</span>
          <ArrowRight size={13} className={styles.actionArrow}/>
        </Link>
      ))}
    >
      {/* Stat cards */}
      <div className="statsGrid">
        {STAT_CARDS.map(c => (
          <div key={c.key} className="statCard">
            <div className="statIcon" style={{ color:c.color, background: c.color + '15' }}><c.icon size={20}/></div>
            <div className="statBody">
              <div className="statValue">{d[c.key] ?? 0}</div>
              <div className="statLabel">{c.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Recent activity */}
      <div className="glassCard">
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'.9rem' }}>
          <h3 style={{ fontWeight:600, fontSize:'1rem', display:'flex', alignItems:'center', gap:'.5rem', color:'#0F172A' }}>
            <Activity size={16}/> Recent Activity
          </h3>
          <Link to="/admin/audit" className={styles.viewAll}>View all</Link>
        </div>
        {(d.recentActivities || []).length === 0 ? (
          <div className={styles.emptyState}>
            <Activity size={32} style={{ color:'#94A3B8' }}/>
            <p>No recent activity</p>
          </div>
        ) : (
          <div className={styles.activityList}>
            {d.recentActivities.map((a, idx) => (
              <div key={idx} className={styles.activityItem}>
                <div>
                  <div className={styles.activityAction}>{a.action?.replace(/_/g,' ')}</div>
                  <div className={styles.activityMeta}>
                    {a.performedBy || 'System'}{a.entityType ? ` · ${a.entityType}` : ''}{a.details ? ` — ${a.details}` : ''}
                  </div>
                </div>
                <div className={styles.activityTime}>{a.createdAt ? new Date(a.createdAt).toLocaleString() : ''}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  )
}
