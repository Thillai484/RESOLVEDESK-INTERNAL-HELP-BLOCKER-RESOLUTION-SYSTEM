import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { adminApi } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import DashboardShell, { AnimatedNumber } from '../../components/dashboard/DashboardShell'
import styles from '../../components/dashboard/DashboardShell.module.css'
import { Users, Building2, Mail, Clock, ArrowRight, UserCheck, Activity, Shield } from 'lucide-react'

const STAT_CARDS = [
  { key:'totalUsers',         label:'Total Users',         icon:Users,     color:'#153A75', bg:'rgba(21,58,117,0.1)' },
  { key:'activeUsers',        label:'Active Users',        icon:UserCheck, color:'#177E5C', bg:'rgba(23,126,92,0.1)' },
  { key:'totalDepartments',   label:'Departments',         icon:Building2, color:'#B58E43', bg:'rgba(197,160,89,0.14)' },
  { key:'totalInvitations',   label:'Total Invited',       icon:Mail,      color:'#4B2C94', bg:'rgba(75,44,148,0.1)' },
  { key:'pendingInvitations', label:'Pending Invites',     icon:Clock,     color:'#B83232', bg:'rgba(184,50,50,0.1)' },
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

  if (loading) {
    return (
      <div className="page-container">
        <div style={{ display:'flex', justifyContent:'center', padding:'4rem' }}>
          <div className="spinner" style={{ width:32, height:32 }}/>
        </div>
      </div>
    )
  }

  const d = data || {}
  const co = d.company || {}
  const companyName = co.name || 'Company'

  const quickActions = [
    { to:'/admin/invitations', label:'Invite Employee',  icon:Mail },
    { to:'/admin/employees',   label:'Manage Employees', icon:Users },
    { to:'/admin/departments', label:'Departments',      icon:Building2 },
    { to:'/admin/sla',         label:'SLA Policies',     icon:Clock },
    { to:'/admin/company',     label:'Company Profile',  icon:Shield },
  ]

  return (
    <DashboardShell
      eyebrow="Company Command Center"
      title={companyName}
      subtitle={`Welcome back, ${user?.displayName?.split(' ')[0] || user?.email} · Oversee users, governance, and workspace configuration.`}
      roleBadge="ADMIN"
      actions={quickActions.map(q => (
        <Link key={q.to} to={q.to} className={styles.actionLink}>
          <div className={styles.actionIcon}><q.icon size={16}/></div>
          <span>{q.label}</span>
          <ArrowRight size={13} className={styles.actionArrow}/>
        </Link>
      ))}
    >
      {/* Executive hero strip */}
      <div className={styles.heroBanner}>
        <div className={styles.heroIconWrap}><Shield size={22}/></div>
        <div className={styles.heroBody}>
          <div className={styles.heroTitle}>Organization Governance Ready</div>
          <div className={styles.heroSub}>
            Invite team members, assign roles &amp; departments, and monitor company-wide audit activity.
          </div>
        </div>
        <Link to="/admin/invitations" className={styles.heroBtn}>
          Invite Member <ArrowRight size={14}/>
        </Link>
      </div>

      {/* Animated KPI cards */}
      <div className={styles.statsGrid}>
        {STAT_CARDS.map((c, idx) => (
          <div key={c.key} className={styles.statCard} style={{ animationDelay: `${0.08 + idx * 0.05}s` }}>
            <div className={styles.statIcon} style={{ color: c.color, background: c.bg }}>
              <c.icon size={20}/>
            </div>
            <div className={styles.statBody}>
              <div className={styles.statValue}><AnimatedNumber value={d[c.key] ?? 0}/></div>
              <div className={styles.statLabel}>{c.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Recent audit activity */}
      <div className={styles.glassCard}>
        <div className={styles.cardHead}>
          <h3 className={styles.cardTitle}>
            <Activity size={17} style={{ color: 'var(--color-gold)' }}/> Recent Security &amp; Audit Activity
          </h3>
          <Link to="/admin/audit" className={styles.viewAll}>
            View all <ArrowRight size={13}/>
          </Link>
        </div>

        {(d.recentActivities || []).length === 0 ? (
          <div className={styles.emptyState}>
            <Activity size={32}/>
            <p>No recent activity recorded yet</p>
          </div>
        ) : (
          <div className={styles.activityList}>
            {d.recentActivities.map((a, idx) => (
              <div key={idx} className={styles.activityItem}>
                <div>
                  <div className={styles.activityAction}>{a.action?.replace(/_/g, ' ')}</div>
                  <div className={styles.activityMeta}>
                    {a.performedBy || 'System'}{a.entityType ? ` · ${a.entityType}` : ''}{a.details ? ` — ${a.details}` : ''}
                  </div>
                </div>
                <div className={styles.activityTime}>
                  {a.createdAt ? new Date(a.createdAt).toLocaleString() : ''}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  )
}
