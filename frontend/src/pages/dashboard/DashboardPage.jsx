import { useEffect, useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { dashboardApi } from '../../services/api'
import StatCard from '../../components/common/StatCard'
import {
  Ticket, AlertTriangle, Clock, CheckCircle,
  Users, Building2, TrendingUp, Shield, BarChart3
} from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, Legend
} from 'recharts'

const COLORS = ['#3B82F6','#10B981','#F59E0B','#EF4444','#8B5CF6','#EC4899','#6B7280','#14B8A6']

export default function DashboardPage() {
  const { profile, role } = useAuth()
  const [stats,   setStats]   = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    dashboardApi.getStats()
      .then(r => setStats(r.data))
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  const greeting = () => {
    const h = new Date().getHours()
    if (h < 12) return 'Good morning'
    if (h < 17) return 'Good afternoon'
    return 'Good evening'
  }

  const isAdmin   = role === 'ADMIN'
  const isManager = role === 'MANAGER'
  const isAgent   = role === 'SUPPORT_AGENT'

  return (
    <div className="page-container">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">{greeting()}, {profile?.fullName?.split(' ')[0]} 👋</h1>
          <p className="page-subtitle">Here's what's happening in your workspace today</p>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid-4" style={{ marginBottom:'1.5rem' }}>
        {(isAdmin || isManager) && <>
          <StatCard loading={loading} icon={<Ticket size={20}/>}       label="Total Requests"   value={stats?.totalRequests}   color="#2563EB"/>
          <StatCard loading={loading} icon={<Clock size={20}/>}         label="Open"             value={stats?.openRequests}    color="#F59E0B"/>
          <StatCard loading={loading} icon={<TrendingUp size={20}/>}    label="In Progress"      value={stats?.inProgressRequests} color="#8B5CF6"/>
          <StatCard loading={loading} icon={<CheckCircle size={20}/>}   label="Resolved"         value={stats?.resolvedRequests} color="#10B981"/>
          {isAdmin && <>
            <StatCard loading={loading} icon={<Users size={20}/>}      label="Active Employees"  value={stats?.activeEmployees}  color="#06B6D4"/>
            <StatCard loading={loading} icon={<Building2 size={20}/>}  label="Departments"       value={stats?.totalDepartments} color="#6366F1"/>
          </>}
          <StatCard loading={loading} icon={<AlertTriangle size={20}/>} label="Active Blockers"  value={stats?.activeBlockers}  color="#EF4444"/>
          <StatCard loading={loading} icon={<Clock size={20}/>}         label="Overdue"          value={stats?.overdueRequests} color="#DC2626"/>
        </>}

        {isAgent && <>
          <StatCard loading={loading} icon={<Ticket size={20}/>}       label="Assigned to Me"   value={stats?.totalRequests}      color="#2563EB"/>
          <StatCard loading={loading} icon={<Clock size={20}/>}         label="New Assignments"  value={stats?.openRequests}        color="#F59E0B"/>
          <StatCard loading={loading} icon={<TrendingUp size={20}/>}    label="In Progress"      value={stats?.inProgressRequests}  color="#8B5CF6"/>
          <StatCard loading={loading} icon={<CheckCircle size={20}/>}   label="Resolved"         value={stats?.resolvedRequests}    color="#10B981"/>
        </>}

        {role === 'EMPLOYEE' && <>
          <StatCard loading={loading} icon={<Ticket size={20}/>}       label="My Requests"      value={stats?.totalRequests}       color="#2563EB"/>
          <StatCard loading={loading} icon={<Clock size={20}/>}         label="Open"             value={stats?.openRequests}        color="#F59E0B"/>
          <StatCard loading={loading} icon={<TrendingUp size={20}/>}    label="In Progress"      value={stats?.inProgressRequests}  color="#8B5CF6"/>
          <StatCard loading={loading} icon={<CheckCircle size={20}/>}   label="Resolved"         value={stats?.resolvedRequests}    color="#10B981"/>
        </>}
      </div>

      {/* Charts */}
      {!loading && stats && (
        <div className="grid-2" style={{ gap:'1.25rem' }}>
          {/* Requests by Status — Pie */}
          {stats.requestsByStatus?.length > 0 && (
            <div className="card">
              <h3 style={{ fontWeight:600, marginBottom:'1.25rem', fontSize:'.95rem' }}>Requests by Status</h3>
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie data={stats.requestsByStatus} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} label={e => e.name}>
                    {stats.requestsByStatus.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]}/>)}
                  </Pie>
                  <Tooltip/>
                  <Legend/>
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Requests by Priority — Bar */}
          {stats.requestsByPriority?.length > 0 && (
            <div className="card">
              <h3 style={{ fontWeight:600, marginBottom:'1.25rem', fontSize:'.95rem' }}>Requests by Priority</h3>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={stats.requestsByPriority} margin={{ top:5, right:10, left:-10, bottom:5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)"/>
                  <XAxis dataKey="name" tick={{ fontSize:12 }}/>
                  <YAxis tick={{ fontSize:12 }}/>
                  <Tooltip/>
                  <Bar dataKey="value" fill="#3B82F6" radius={[4,4,0,0]}>
                    {stats.requestsByPriority.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]}/>)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Requests over time — Line */}
          {stats.requestsOverTime?.length > 0 && (
            <div className="card" style={{ gridColumn:'1/-1' }}>
              <h3 style={{ fontWeight:600, marginBottom:'1.25rem', fontSize:'.95rem' }}>Requests Over Time (Last 30 Days)</h3>
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={stats.requestsOverTime} margin={{ top:5, right:10, left:-10, bottom:5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)"/>
                  <XAxis dataKey="name" tick={{ fontSize:11 }}/>
                  <YAxis tick={{ fontSize:11 }}/>
                  <Tooltip/>
                  <Line type="monotone" dataKey="value" stroke="#3B82F6" strokeWidth={2} dot={false}/>
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Requests by Department — Bar */}
          {(isAdmin || isManager) && stats.requestsByDepartment?.length > 0 && (
            <div className="card" style={{ gridColumn:'1/-1' }}>
              <h3 style={{ fontWeight:600, marginBottom:'1.25rem', fontSize:'.95rem' }}>Requests by Department</h3>
              <ResponsiveContainer width="100%" height={220}>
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

      {loading && (
        <div style={{ display:'flex', justifyContent:'center', padding:'3rem' }}>
          <div className="spinner" style={{ width:32, height:32, borderWidth:3 }}/>
        </div>
      )}
    </div>
  )
}
