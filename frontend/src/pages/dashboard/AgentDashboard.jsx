import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useDashboard, greeting } from './useDashboard'
import StatCard from '../../components/common/StatCard'
import RecentRequests from './RecentRequests'
import RoleBadge from './RoleBadge'
import { Ticket, Clock, TrendingUp, CheckCircle, Inbox, ArrowRight } from 'lucide-react'

export default function AgentDashboard() {
  const { profile, companyName } = useAuth()
  const { stats, recent, loading } = useDashboard()

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">{greeting()}, {profile?.fullName?.split(' ')[0]} 👋</h1>
          <div style={{ marginTop:'.35rem' }}><RoleBadge/></div>
          <p className="page-subtitle">{companyName} · Support agent — your request queue</p>
        </div>
        <Link to="/requests" className="btn btn-primary"><Inbox size={15}/> Open Queue</Link>
      </div>

      <div className="grid-4" style={{ marginBottom:'1.5rem' }}>
        <StatCard loading={loading} icon={<Ticket size={20}/>}      label="My Assigned"      value={stats?.totalRequests}      color="#2563EB"/>
        <StatCard loading={loading} icon={<Clock size={20}/>}        label="New / Unassigned" value={stats?.openRequests}       color="#F59E0B"/>
        <StatCard loading={loading} icon={<TrendingUp size={20}/>}   label="In Progress"       value={stats?.inProgressRequests} color="#8B5CF6"/>
        <StatCard loading={loading} icon={<CheckCircle size={20}/>}  label="Resolved"          value={stats?.resolvedRequests}   color="#10B981"/>
      </div>

      <div className="card" style={{ padding:'1.25rem', marginBottom:'1.5rem', display:'flex', alignItems:'center', gap:'1rem', background:'var(--color-primary-light, #EFF6FF)' }}>
        <Inbox size={28} style={{ color:'var(--color-primary)', flexShrink:0 }}/>
        <div style={{ flex:1 }}>
          <div style={{ fontWeight:600, fontSize:'.92rem' }}>Work the queue</div>
          <div style={{ fontSize:'.82rem', color:'var(--color-text-muted)' }}>
            Accept unassigned requests, update statuses and communicate with employees.
          </div>
        </div>
        <Link to="/requests" className="btn btn-primary" style={{ whiteSpace:'nowrap' }}>
          View Queue <ArrowRight size={14}/>
        </Link>
      </div>

      <div className="card" style={{ padding:0, overflow:'hidden' }}>
        <div style={{ padding:'1rem 1.25rem', borderBottom:'1px solid var(--color-border)', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
          <h3 style={{ fontWeight:600, fontSize:'.95rem' }}>Recent Requests</h3>
          <Link to="/requests" style={{ fontSize:'.82rem', color:'var(--color-primary)' }}>View all →</Link>
        </div>
        <RecentRequests requests={recent} loading={loading}/>
      </div>
    </div>
  )
}
