import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useDashboard, greeting } from './useDashboard'
import StatCard from '../../components/common/StatCard'
import RecentRequests from './RecentRequests'
import RoleBadge from './RoleBadge'
import { Ticket, Clock, TrendingUp, CheckCircle, AlertTriangle, BarChart3, Users } from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts'

export default function ManagerDashboard() {
  const { profile, companyName } = useAuth()
  const { stats, recent, loading } = useDashboard()

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">{greeting()}, {profile?.fullName?.split(' ')[0]} 👋</h1>
          <div style={{ marginTop:'.35rem' }}><RoleBadge/></div>
          <p className="page-subtitle">{companyName} · Manager dashboard — team workload & SLA</p>
        </div>
        <Link to="/analytics" className="btn btn-secondary"><BarChart3 size={15}/> Analytics</Link>
      </div>

      <div className="grid-4" style={{ marginBottom:'1.5rem' }}>
        <StatCard loading={loading} icon={<Ticket size={20}/>}       label="Total Requests"    value={stats?.totalRequests}      color="#2563EB"/>
        <StatCard loading={loading} icon={<Clock size={20}/>}         label="Open"              value={stats?.openRequests}       color="#F59E0B"/>
        <StatCard loading={loading} icon={<TrendingUp size={20}/>}    label="In Progress"       value={stats?.inProgressRequests} color="#8B5CF6"/>
        <StatCard loading={loading} icon={<CheckCircle size={20}/>}   label="Resolved"          value={stats?.resolvedRequests}   color="#10B981"/>
        <StatCard loading={loading} icon={<AlertTriangle size={20}/>} label="Active Blockers"   value={stats?.activeBlockers}    color="#EF4444"/>
        <StatCard loading={loading} icon={<Clock size={20}/>}         label="Overdue"           value={stats?.overdueRequests}    color="#DC2626"/>
        <StatCard loading={loading} icon={<ShieldIcon/>}              label="SLA Breaches"      value={stats?.slaBreaches}        color="#B45309"/>
        <StatCard loading={loading} icon={<Users size={20}/>}         label="Employees"         value={stats?.activeEmployees}    color="#06B6D4"/>
      </div>

      {!loading && stats && (
        <div className="grid-2" style={{ gap:'1.25rem', marginBottom:'1.5rem' }}>
          {stats.requestsByDepartment?.length > 0 && (
            <div className="card" style={{ gridColumn:'1/-1' }}>
              <h3 style={{ fontWeight:600, marginBottom:'1.25rem', fontSize:'.95rem' }}>Requests by Department — Team Workload</h3>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={stats.requestsByDepartment} margin={{ top:5, right:10, left:-10, bottom:5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)"/>
                  <XAxis dataKey="name" tick={{ fontSize:12 }}/>
                  <YAxis tick={{ fontSize:12 }}/>
                  <Tooltip/>
                  <Bar dataKey="value" fill="#6366F1" radius={[4,4,0,0]}/>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      )}

      <div className="card" style={{ padding:0, overflow:'hidden' }}>
        <div style={{ padding:'1rem 1.25rem', borderBottom:'1px solid var(--color-border)', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
          <h3 style={{ fontWeight:600, fontSize:'.95rem' }}>Department Requests</h3>
          <Link to="/requests" style={{ fontSize:'.82rem', color:'var(--color-primary)' }}>View all →</Link>
        </div>
        <RecentRequests requests={recent} loading={loading}/>
      </div>
    </div>
  )
}

function ShieldIcon() {
  return <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
}
