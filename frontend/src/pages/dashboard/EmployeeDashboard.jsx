import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useDashboard, greeting } from './useDashboard'
import DashboardShell from '../../components/dashboard/DashboardShell'
import styles from './EmployeeDashboard.module.css'
import { Ticket, Clock, TrendingUp, CheckCircle, Plus, LifeBuoy } from 'lucide-react'

const STAT_CARDS = [
  { key:'totalRequests',      label:'My Requests',  icon:Ticket,      color:'#2563EB' },
  { key:'openRequests',       label:'Open',         icon:Clock,        color:'#F59E0B' },
  { key:'inProgressRequests', label:'In Progress',  icon:TrendingUp,   color:'#8B5CF6' },
  { key:'resolvedRequests',   label:'Resolved',     icon:CheckCircle,  color:'#10B981' },
]

export default function EmployeeDashboard() {
  const { profile, companyName } = useAuth()
  const { stats, recent, loading } = useDashboard()

  const quickActions = [
    { to:'/requests/new', label:'New Request', icon:Plus },
    { to:'/blockers/new', label:'Report Blocker', icon:LifeBuoy },
  ]

  return (
    <DashboardShell
      title={`${greeting()}, ${profile?.fullName?.split(' ')[0]}`}
      subtitle={`${companyName} · My requests & support`}
      roleBadge="EMPLOYEE"
      actions={quickActions.map(q => (
        <Link key={q.to} to={q.to} className={styles.actionLink}>
          <div className={styles.actionIcon}><q.icon size={16}/></div>
          <span>{q.label}</span>
        </Link>
      ))}
    >
      {/* Stat cards */}
      <div className={styles.statsGrid}>
        {STAT_CARDS.map(c => (
          <div key={c.key} className={styles.statCard}>
            <div className={styles.statIcon} style={{ color:c.color, background: c.color + '15' }}><c.icon size={20}/></div>
            <div className={styles.statBody}>
              <div className={styles.statValue}>{stats?.[c.key] ?? 0}</div>
              <div className={styles.statLabel}>{c.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Blocker CTA */}
      <div className={styles.ctaCard}>
        <LifeBuoy size={28} className={styles.ctaIcon}/>
        <div className={styles.ctaBody}>
          <div className={styles.ctaTitle}>Facing a blocker?</div>
          <div className={styles.ctaSub}>
            Report it for impact analysis — your manager and support team are notified.
          </div>
        </div>
        <Link to="/blockers/new" className={styles.ctaBtn}>Report Blocker</Link>
      </div>

      {/* Recent requests */}
      <div className={styles.glassCard} style={{ padding:0 }}>
        <div style={{ padding:'1rem 1.5rem', borderBottom:'1px solid #E2E8F0', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
          <h3 style={{ fontWeight:600, fontSize:'1rem', color:'#0F172A' }}>My Recent Requests</h3>
          <Link to="/requests" className={styles.viewAll}>View all →</Link>
        </div>
        <div style={{ padding:'1rem 1.5rem' }}>
          <RecentRequests requests={recent} loading={loading}/>
        </div>
      </div>
    </DashboardShell>
  )
}
