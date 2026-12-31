import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useDashboard, greeting } from './useDashboard'
import DashboardShell, { AnimatedNumber } from '../../components/dashboard/DashboardShell'
import RecentRequests from './RecentRequests'
import styles from '../../components/dashboard/DashboardShell.module.css'
import { Ticket, Clock, TrendingUp, CheckCircle, Inbox, ArrowRight, Gauge, BarChart3 } from 'lucide-react'

const STAT_CARDS = [
  { key:'totalRequests',      label:'My Assigned',      icon:Ticket,      color:'#153A75', bg:'rgba(21,58,117,0.1)' },
  { key:'openRequests',       label:'New / Unassigned', icon:Clock,       color:'#B58E43', bg:'rgba(197,160,89,0.14)' },
  { key:'inProgressRequests', label:'In Progress',      icon:TrendingUp,  color:'#147A7B', bg:'rgba(20,122,123,0.1)' },
  { key:'resolvedRequests',   label:'Resolved',         icon:CheckCircle, color:'#177E5C', bg:'rgba(23,126,92,0.1)' },
]

export default function AgentDashboard() {
  const { profile, companyName } = useAuth()
  const { stats, recent, loading } = useDashboard()

  const quickActions = [
    { to:'/requests?view=mine',  label:'My Assigned Queue', icon:Inbox },
    { to:'/requests?status=NEW', label:'Pending Queue',     icon:Ticket },
    { to:'/agent/sla',           label:'SLA Tracking',      icon:Gauge },
    { to:'/agent/performance',   label:'My Performance',    icon:BarChart3 },
  ]

  return (
    <DashboardShell
      eyebrow={`${companyName || 'Organization'} · Support Workspace`}
      title={`${greeting()}, ${profile?.fullName?.split(' ')[0]}`}
      subtitle="Stay focused on your assigned requests, SLA commitments, and rapid resolutions."
      roleBadge="SUPPORT_AGENT"
      actions={quickActions.map(q => (
        <Link key={q.to} to={q.to} className={styles.actionLink}>
          <div className={styles.actionIcon}><q.icon size={16}/></div>
          <span>{q.label}</span>
          <ArrowRight size={13} className={styles.actionArrow}/>
        </Link>
      ))}
    >
      {/* Focused Queue Hero */}
      <div className={styles.heroBanner} style={{ background: 'linear-gradient(125deg, #071326 0%, #0E3451 65%, #147A7B 100%)' }}>
        <div className={styles.heroIconWrap}><Inbox size={22}/></div>
        <div className={styles.heroBody}>
          <div className={styles.heroTitle}>Work the Support Queue</div>
          <div className={styles.heroSub}>
            Review assigned tickets, update statuses, attach internal notes, and keep employees informed.
          </div>
        </div>
        <Link to="/requests?view=mine" className={styles.heroBtn}>
          Open Queue <ArrowRight size={14}/>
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
              <div className={styles.statValue}><AnimatedNumber value={stats?.[c.key] ?? 0}/></div>
              <div className={styles.statLabel}>{c.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Recent requests */}
      <div className={styles.glassCard} style={{ padding:0 }}>
        <div className={styles.cardHeadFlush}>
          <h3 className={styles.cardTitle}>
            <Ticket size={17} style={{ color: 'var(--role-accent)' }}/> Recent Requests
          </h3>
          <Link to="/requests" className={styles.viewAll}>
            View all <ArrowRight size={13}/>
          </Link>
        </div>
        <div style={{ padding:'0.5rem 0.75rem 0.75rem' }}>
          <RecentRequests requests={recent} loading={loading}/>
        </div>
      </div>
    </DashboardShell>
  )
}
