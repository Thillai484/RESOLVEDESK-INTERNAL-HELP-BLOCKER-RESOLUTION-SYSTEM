import { useEffect, useState } from 'react'
import { dashboardApi } from '../../services/api'
import StatCard from '../../components/common/StatCard'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, Legend,
} from 'recharts'
import { Ticket, CheckCircle, Clock, AlertTriangle } from 'lucide-react'

const COLORS = ['#1B3A6B','#C9A84C','#2563EB','#8B5CF6','#10B981','#F59E0B','#DC2626','#64748B']

export default function ManagerReportsPage() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    dashboardApi.getStats().then(r => setStats(r.data)).finally(() => setLoading(false))
  }, [])

  const resolutionRate = stats && stats.totalRequests > 0
    ? Math.round((stats.resolvedRequests / stats.totalRequests) * 100) : 0

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Department Reports</h1>
          <p className="page-subtitle">Performance summary for your managed departments</p>
        </div>
      </div>

      <div className="grid-4" style={{ marginBottom:'1.5rem' }}>
        <StatCard loading={loading} icon={<Ticket size={20}/>}      label="Total Requests"   value={stats?.totalRequests}      color="#1B3A6B"/>
        <StatCard loading={loading} icon={<CheckCircle size={20}/>}  label="Resolved"         value={stats?.resolvedRequests}   color="#10B981"/>
        <StatCard loading={loading} icon={<Clock size={20}/>}        label="In Progress"     value={stats?.inProgressRequests} color="#8B5CF6"/>
        <StatCard loading={loading} icon={<AlertTriangle size={20}/>}label="Overdue"          value={stats?.overdueRequests}    color="#DC2626"/>
      </div>

      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(340px,1fr))', gap:'1.25rem', marginBottom:'1.25rem' }}>
        <div className="card">
          <h3 style={{ fontWeight:600, fontSize:'.9rem', marginBottom:'1rem' }}>Requests by Status</h3>
          {stats?.requestsByStatus?.length ? (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={stats.requestsByStatus} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                  {stats.requestsByStatus.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]}/>)}
                </Pie>
                <Tooltip/>
              </PieChart>
            </ResponsiveContainer>
          ) : <p style={{ color:'var(--color-text-muted)', fontSize:'.85rem' }}>No data yet</p>}
        </div>

        <div className="card">
          <h3 style={{ fontWeight:600, fontSize:'.9rem', marginBottom:'1rem' }}>Requests by Priority</h3>
          {stats?.requestsByPriority?.length ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={stats.requestsByPriority} margin={{ top:5, right:10, left:-20, bottom:5 }}>
                <CartesianGrid strokeDasharray="3 3"/>
                <XAxis dataKey="name" fontSize={11}/>
                <YAxis fontSize={11}/>
                <Tooltip/>
                <Bar dataKey="value" fill="#C9A84C" radius={[4,4,0,0]}/>
              </BarChart>
            </ResponsiveContainer>
          ) : <p style={{ color:'var(--color-text-muted)', fontSize:'.85rem' }}>No data yet</p>}
        </div>
      </div>

      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(340px,1fr))', gap:'1.25rem' }}>
        <div className="card">
          <h3 style={{ fontWeight:600, fontSize:'.9rem', marginBottom:'1rem' }}>Requests by Department</h3>
          {stats?.requestsByDepartment?.length ? (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={stats.requestsByDepartment} layout="vertical" margin={{ top:5, right:20, left:10, bottom:5 }}>
                <CartesianGrid strokeDasharray="3 3"/>
                <XAxis type="number" fontSize={11}/>
                <YAxis dataKey="name" type="category" fontSize={11} width={110}/>
                <Tooltip/>
                <Bar dataKey="value" fill="#1B3A6B" radius={[0,4,4,0]}/>
              </BarChart>
            </ResponsiveContainer>
          ) : <p style={{ color:'var(--color-text-muted)', fontSize:'.85rem' }}>No data yet</p>}
        </div>

        <div className="card">
          <h3 style={{ fontWeight:600, fontSize:'.9rem', marginBottom:'1rem' }}>Last 30 Days Trend</h3>
          {stats?.requestsOverTime?.length ? (
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={stats.requestsOverTime} margin={{ top:5, right:20, left:-20, bottom:5 }}>
                <CartesianGrid strokeDasharray="3 3"/>
                <XAxis dataKey="name" fontSize={10}/>
                <YAxis fontSize={11}/>
                <Tooltip/>
                <Legend/>
                <Line type="monotone" dataKey="value" stroke="#C9A84C" strokeWidth={2} dot={false} name="Requests"/>
              </LineChart>
            </ResponsiveContainer>
          ) : <p style={{ color:'var(--color-text-muted)', fontSize:'.85rem' }}>No data yet</p>}
          <div style={{ marginTop:'1rem', paddingTop:'1rem', borderTop:'1px solid var(--color-border)', fontSize:'.85rem' }}>
            <strong>Resolution rate:</strong> {resolutionRate}%
          </div>
        </div>
      </div>
    </div>
  )
}
