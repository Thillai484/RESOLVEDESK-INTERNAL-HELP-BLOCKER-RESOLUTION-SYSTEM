import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useDashboard, greeting } from './useDashboard'
import StatCard from '../../components/common/StatCard'
import RecentRequests from './RecentRequests'
import RoleBadge from './RoleBadge'
import {
  Ticket, Clock, TrendingUp, CheckCircle, Users, Building2,
  AlertTriangle, Plus, MailPlus, Settings, BarChart3, Shield
} from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, Legend
} from 'recharts'

const COLORS = ['#3B82F6','#10B981','#F59E0B','#EF4444','#8B5CF6','#EC4899','#6B7280','#14B8A6']

export default function AdminDashboard() {
  const { profile, companyName } = useAuth()
  const { stats, recent, loading } = useDashboard()

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">{greeting()}, {profile?.fullName?.split(' ')[0]} 👋</h1>
          <div style={{ marginTop:'.35rem' }}><RoleBadge/></div>
          <p className="page-subtitle">{companyName} · Administrator overview</p>
        </div>
      </div>

      <div className="grid-4" style={{ marginBottom:'1.5rem' }}>
        <StatCard loading={loading} icon={<Ticket size={20}/>}      label="Total Requests"    value={stats?.totalRequests}     color="#2563EB"/>
        <StatCard loading={loading} icon={<Clock size={20}/>}        label="Open"              value={stats?.openRequests}      color="#F59E0B"/>
        <StatCard loading={loading} icon={<TrendingUp size={20}/>}   label="In Progress"       value={stats?.inProgressRequests} color="#8B5CF6"/>
        <StatCard loading={loading} icon={<CheckCircle size={20}/>}  label="Resolved"          value={stats?.resolvedRequests}  color="#10B981"/>
        <StatCard loading={loading} icon={<Users size={20}/>}       label="Active Employees"  value={stats?.activeEmployees}   color="#06B6D4"/>
        <StatCard loading={loading} icon={<Building2 size={20}/>}   label="Departments"       value={stats?.totalDepartments}  color="#6366F1"/>
        <StatCard loading={loading} icon={<AlertTriangle size={20}/>} label="Active Blockers" value={stats?.activeBlockers}   color="#EF4444"/>
        <StatCard loading={loading} icon={<Clock size={20}/>}        label="SLA Breaches"     value={stats?.slaBreaches}       color="#DC2626"/>
      </div>

      {/* Quick actions */}
      <div style={{ display:'flex', gap:'.75rem', flexWrap:'wrap', marginBottom:'1.5rem' }}>
        <Link to="/admin/invitations" className="btn btn-primary"><MailPlus size={15}/> Invite Employee</Link>
        <Link to="/admin/departments" className="btn btn-secondary"><Building2 size={15}/> Departments</Link>
        <Link to="/admin/sla" className="btn btn-secondary"><Settings size={15}/> SLA Policies</Link>
        <Link to="/admin/audit" className="btn btn-secondary"><Shield size={15}/> Audit Logs</Link>
        <Link to="/analytics" className="btn btn-secondary"><BarChart3 size={15}/> Analytics</Link>
      </div>

      {!loading && stats && (
        <div className="grid-2" style={{ gap:'1.25rem', marginBottom:'1.5rem' }}>
          {stats.requestsByStatus?.length > 0 && (
            <div className="card">
              <h3 style={{ fontWeight:600, marginBottom:'1.25rem', fontSize:'.95rem' }}>Requests by Status</h3>
              <ResponsiveContainer width="100%" height={240}>
                <PieChart>
                  <Pie data={stats.requestsByStatus} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={85} label={e => e.name}>
                    {stats.requestsByStatus.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]}/>)}
                  </Pie>
                  <Tooltip/><Legend/>
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
          {stats.requestsByDepartment?.length > 0 && (
            <div className="card">
              <h3 style={{ fontWeight:600, marginBottom:'1.25rem', fontSize:'.95rem' }}>Requests by Department</h3>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={stats.requestsByDepartment} margin={{ top:5, right:10, left:-10, bottom:5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)"/>
                  <XAxis dataKey="name" tick={{ fontSize:11 }}/>
                  <YAxis tick={{ fontSize:11 }}/>
                  <Tooltip/>
                  <Bar dataKey="value" fill="#6366F1" radius={[4,4,0,0]}/>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
          {stats.requestsOverTime?.length > 0 && (
            <div className="card" style={{ gridColumn:'1/-1' }}>
              <h3 style={{ fontWeight:600, marginBottom:'1.25rem', fontSize:'.95rem' }}>Requests Over Time (Last 30 Days)</h3>
              <ResponsiveContainer width="100%" height={210}>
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
        </div>
      )}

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
