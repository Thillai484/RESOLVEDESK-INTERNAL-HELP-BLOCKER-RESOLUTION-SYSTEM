import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useDashboard, greeting } from './useDashboard'
import DashboardShell, { AnimatedNumber } from '../../components/dashboard/DashboardShell'
import RecentRequests from './RecentRequests'
import styles from '../../components/dashboard/DashboardShell.module.css'
import { Ticket, Clock, TrendingUp, CheckCircle, Plus, LifeBuoy, ArrowRight } from 'lucide-react'

const STAT_CARDS = [
  { key:'totalRequests',      label:'My Requests', icon:Ticket,      color:'#153A75', bg:'rgba(21,58,117,0.1)' },
  { key:'openRequests',       label:'Open',        icon:Clock,       color:'#B58E43', bg:'rgba(197,160,89,0.14)' },
  { key:'inProgressRequests', label:'In Progress', icon:TrendingUp,  color:'#4B2C94', bg:'rgba(75,44,148,0.1)' },
  { key:'resolvedRequests',   label:'Resolved',    icon:CheckCircle, color:'#1E6F5C', bg:'rgba(30,111,92,0.1)' },
]

export default function EmployeeDashboard() {
  const { profile, companyName } = useAuth()
  const { stats, recent, loading } = useDashboard()

  const quickActions = [
    { to:'/requests/new',      label:'Create Request',  icon:Plus },
    { to:'/blockers/new',      label:'Report Blocker',  icon:LifeBuoy },
    { to:'/requests',          label:'My Requests',     icon:Ticket },
    { to:'/requests?history=1',label:'Request History', icon:Clock },
  ]

  return (
    <DashboardShell
      eyebrow={`${companyName || 'Organization'} · Employee Portal`}
      title={`${greeting()}, ${profile?.fullName?.split(' ')[0]}`}
      subtitle="Submit support requests, attach screenshots or voice notes, and track every update."
      roleBadge="EMPLOYEE"
      actions={quickActions.map(q => (
        <Link key={q.to} to={q.to} className={styles.actionLink}>
          <div className={styles.actionIcon}><q.icon size={16}/></div>
          <span>{q.label}</span>
          <ArrowRight size={13} className={styles.actionArrow}/>
        </Link>
      ))}
    >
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

      {/* Royal Blocker CTA */}
      <div className={styles.heroBanner} style={{ background: 'linear-gradient(125deg, #071326 0%, #0E2F35 65%, #1E6F5C 100%)' }}>
        <div className={styles.heroIconWrap}><LifeBuoy size={22}/></div>
        <div className={styles.heroBody}>
          <div className={styles.heroTitle}>Facing a workplace blocker?</div>
          <div className={styles.heroSub}>
            Escalate it with impact details so your manager and support team can prioritize immediately.
          </div>
        </div>
        <Link to="/blockers/new" className={styles.heroBtn}>
          Report Blocker <ArrowRight size={14}/>
        </Link>
      </div>

      {/* Recent personal requests */}
      <div className={styles.glassCard} style={{ padding:0 }}>
        <div className={styles.cardHeadFlush}>
          <h3 className={styles.cardTitle}>
            <Ticket size={17} style={{ color: 'var(--role-accent)' }}/> My Recent Requests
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
