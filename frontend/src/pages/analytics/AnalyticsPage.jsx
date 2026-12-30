import { useEffect, useState } from 'react'
import { dashboardApi } from '../../services/api'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, Legend
} from 'recharts'

const COLORS = ['#3B82F6','#10B981','#F59E0B','#EF4444','#8B5CF6','#EC4899','#6B7280']

export default function AnalyticsPage() {
  const [stats,   setStats]   = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    dashboardApi.getStats()
      .then(r => setStats(r.data))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div style={{ display:'flex', justifyContent:'center', padding:'4rem' }}><div className="spinner" style={{ width:32, height:32 }}/></div>

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Analytics & Reports</h1>
          <p className="page-subtitle">Platform-wide performance insights</p>
        </div>
      </div>

      {stats && (
        <div style={{ display:'flex', flexDirection:'column', gap:'1.25rem' }}>
          {/* Overview row */}
          <div className="grid-4">
            {[
              { label:'Total Requests',   value: stats.totalRequests    },
              { label:'Resolved',         value: stats.resolvedRequests },
              { label:'Open',             value: stats.openRequests     },
              { label:'Active Blockers',  value: stats.activeBlockers   },
            ].map(({ label, value }) => (
              <div key={label} className="stat-card">
                <div className="stat-label">{label}</div>
                <div className="stat-value">{value?.toLocaleString() ?? 0}</div>
              </div>
            ))}
          </div>

          <div className="grid-2">
            {/* Requests by Status */}
            {stats.requestsByStatus?.length > 0 && (
              <div className="card">
                <h3 style={{ fontWeight:600, marginBottom:'1rem', fontSize:'.95rem' }}>Requests by Status</h3>
                <ResponsiveContainer width="100%" height={260}>
                  <PieChart>
                    <Pie data={stats.requestsByStatus} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} label={e => e.name} labelLine>
                      {stats.requestsByStatus.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]}/>)}
                    </Pie>
                    <Tooltip/><Legend/>
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}

            {/* Requests by Priority */}
            {stats.requestsByPriority?.length > 0 && (
              <div className="card">
                <h3 style={{ fontWeight:600, marginBottom:'1rem', fontSize:'.95rem' }}>Requests by Priority</h3>
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={stats.requestsByPriority} margin={{ top:5, right:10, left:-10, bottom:5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)"/>
                    <XAxis dataKey="name" tick={{ fontSize:12 }}/><YAxis tick={{ fontSize:12 }}/>
                    <Tooltip/>
                    <Bar dataKey="value" radius={[4,4,0,0]}>
                      {stats.requestsByPriority.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]}/>)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}

            {/* Requests over Time */}
            {stats.requestsOverTime?.length > 0 && (
              <div className="card" style={{ gridColumn:'1/-1' }}>
                <h3 style={{ fontWeight:600, marginBottom:'1rem', fontSize:'.95rem' }}>Requests Over Time (Last 30 Days)</h3>
                <ResponsiveContainer width="100%" height={240}>
                  <LineChart data={stats.requestsOverTime} margin={{ top:5, right:10, left:-10, bottom:5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)"/>
                    <XAxis dataKey="name" tick={{ fontSize:11 }}/><YAxis tick={{ fontSize:11 }}/>
                    <Tooltip/><Legend/>
                    <Line type="monotone" dataKey="value" stroke="#3B82F6" strokeWidth={2} dot={false} name="Requests"/>
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}

            {/* By Department */}
            {stats.requestsByDepartment?.length > 0 && (
              <div className="card" style={{ gridColumn:'1/-1' }}>
                <h3 style={{ fontWeight:600, marginBottom:'1rem', fontSize:'.95rem' }}>Requests by Department</h3>
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={stats.requestsByDepartment} margin={{ top:5, right:10, left:-10, bottom:5 }} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)"/>
                    <XAxis type="number" tick={{ fontSize:12 }}/><YAxis type="category" dataKey="name" width={120} tick={{ fontSize:12 }}/>
                    <Tooltip/>
                    <Bar dataKey="value" fill="#6366F1" radius={[0,4,4,0]}/>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
