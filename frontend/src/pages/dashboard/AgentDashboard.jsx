import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useDashboard, greeting } from './useDashboard'
import DashboardShell from '../../components/dashboard/DashboardShell'
import styles from './AgentDashboard.module.css'
import { Ticket, Clock, TrendingUp, CheckCircle, Inbox, ArrowRight } from 'lucide-react'

const STAT_CARDS = [
  { key:'totalRequests',      label:'My Assigned',      icon:Ticket,      color:'#2563EB' },
  { key:'openRequests',       label:'New / Unassigned', icon:Clock,        color:'#F59E0B' },
  { key:'inProgressRequests', label:'In Progress',       icon:TrendingUp,   color:'#8B5CF6' },
  { key:'resolvedRequests',   label:'Resolved',          icon:CheckCircle,  color:'#10B981' },
]

export default function AgentDashboard() {
  const { profile, companyName } = useAuth()
  const { stats, recent, loading } = useDashboard()

  const quickActions = [
    { to:'/requests', label:'View Queue', icon:Inbox },
  ]

  return (
    <DashboardShell
      title={`${greeting()}, ${profile?.fullName?.split(' ')[0]}`}
      subtitle={`${companyName} · Support agent — your request queue`}
      roleBadge="SUPPORT_AGENT"
      actions={quickActions.map(q => (
        <Link key={q.to} to={q.to} className={styles.actionLink}>
          <div className={styles.actionIcon}><q.icon size={16}/></div>
          <span>{q.label}</span>
          <ArrowRight size={13} className={styles.actionArrow}/>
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

      {/* CTA card */}
      <div className={styles.ctaCard}>
        <Inbox size={28} className={styles.ctaIcon}/>
        <div className={styles.ctaBody}>
          <div className={styles.ctaTitle}>Work the queue</div>
          <div className={styles.ctaSub}>
            Accept unassigned requests, update statuses and communicate with employees.
          </div>
        </div>
        <Link to="/requests" className={styles.ctaBtn}>
          View Queue <ArrowRight size={14}/>
        </Link>
      </div>

      {/* Recent requests */}
      <div className={styles.glassCard} style={{ padding:0 }}>
        <div style={{ padding:'1rem 1.5rem', borderBottom:'1px solid #E2E8F0', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
          <h3 style={{ fontWeight:600, fontSize:'1rem', color:'#0F172A' }}>Recent Requests</h3>
          <Link to="/requests" className={styles.viewAll}>View all →</Link>
        </div>
        <div style={{ padding:'1rem 1.5rem' }}>
          <RecentRequests requests={recent} loading={loading}/>
        </div>
      </div>
    </DashboardShell>
  )
}
