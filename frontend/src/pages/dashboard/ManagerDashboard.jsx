import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useDashboard, greeting } from './useDashboard'
import DashboardShell from '../../components/dashboard/DashboardShell'
import styles from './ManagerDashboard.module.css'
import { Ticket, Clock, TrendingUp, CheckCircle, AlertTriangle, BarChart3, Users, Shield } from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts'

const STAT_CARDS = [
  { key:'totalRequests',      label:'Total Requests',    icon:Ticket,       color:'#2563EB' },
  { key:'openRequests',       label:'Open',              icon:Clock,        color:'#F59E0B' },
  { key:'inProgressRequests', label:'In Progress',       icon:TrendingUp,   color:'#8B5CF6' },
  { key:'resolvedRequests',   label:'Resolved',          icon:CheckCircle,  color:'#10B981' },
  { key:'activeBlockers',     label:'Active Blockers',   icon:AlertTriangle,color:'#EF4444' },
  { key:'overdueRequests',    label:'Overdue',           icon:Clock,        color:'#DC2626' },
  { key:'slaBreaches',        label:'SLA Breaches',      icon:Shield,       color:'#B45309' },
  { key:'activeEmployees',    label:'Employees',         icon:Users,        color:'#06B6D4' },
]

export default function ManagerDashboard() {
  const { profile, companyName } = useAuth()
  const { stats, recent, loading } = useDashboard()

  const quickActions = [
    { to:'/requests', label:'View Requests', icon:Ticket },
    { to:'/blockers', label:'Blockers', icon:AlertTriangle },
    { to:'/analytics', label:'Analytics', icon:BarChart3 },
  ]

  return (
    <DashboardShell
      title={`${greeting()}, ${profile?.fullName?.split(' ')[0]}`}
      subtitle={`${companyName} · Manager dashboard — team workload & SLA`}
      roleBadge="MANAGER"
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

      {/* Chart */}
      {!loading && stats && stats.requestsByDepartment?.length > 0 && (
        <div className={styles.glassCard}>
          <h3 style={{ fontWeight:600, marginBottom:'1.25rem', fontSize:'1rem', color:'#0F172A' }}>
            Requests by Department — Team Workload
          </h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={stats.requestsByDepartment} margin={{ top:5, right:10, left:-10, bottom:5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0"/>
              <XAxis dataKey="name" tick={{ fontSize:12 }}/>
              <YAxis tick={{ fontSize:12 }}/>
              <Tooltip/>
              <Bar dataKey="value" fill="#6366F1" radius={[4,4,0,0]}/>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Recent requests */}
      <div className={styles.glassCard} style={{ padding:0 }}>
        <div style={{ padding:'1rem 1.5rem', borderBottom:'1px solid #E2E8F0', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
          <h3 style={{ fontWeight:600, fontSize:'1rem', color:'#0F172A' }}>Department Requests</h3>
          <Link to="/requests" className={styles.viewAll}>View all →</Link>
        </div>
        <div style={{ padding:'1rem 1.5rem' }}>
          <RecentRequests requests={recent} loading={loading}/>
        </div>
      </div>
    </DashboardShell>
  )
}
