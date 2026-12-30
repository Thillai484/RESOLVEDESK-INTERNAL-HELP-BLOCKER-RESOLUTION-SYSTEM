import { useEffect, useState } from 'react'
import { dashboardApi } from '../../services/api'
import StatCard from '../../components/common/StatCard'
import {
  Ticket, Clock, TrendingUp, CheckCircle, AlertTriangle, Inbox,
} from 'lucide-react'

export default function AgentPerformancePage() {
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
          <h1 className="page-title">My Performance</h1>
          <p className="page-subtitle">Your personal workload and resolution statistics</p>
        </div>
      </div>

      <div className="grid-4" style={{ marginBottom:'1.5rem' }}>
        <StatCard loading={loading} icon={<Ticket size={20}/>}       label="Assigned to Me"   value={stats?.totalRequests}      color="#2563EB"/>
        <StatCard loading={loading} icon={<Clock size={20}/>}         label="New / Unassigned" value={stats?.openRequests}       color="#F59E0B"/>
        <StatCard loading={loading} icon={<TrendingUp size={20}/>}    label="In Progress"      value={stats?.inProgressRequests} color="#8B5CF6"/>
        <StatCard loading={loading} icon={<CheckCircle size={20}/>}   label="Resolved"         value={stats?.resolvedRequests}   color="#10B981"/>
      </div>

      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(240px,1fr))', gap:'1rem' }}>
        <div className="card">
          <h3 style={{ fontWeight:600, fontSize:'.9rem', marginBottom:'1rem' }}>Resolution Rate</h3>
          <div style={{ fontSize:'2rem', fontWeight:800, color:'var(--color-primary)' }}>{resolutionRate}%</div>
          <div style={{ height:8, borderRadius:4, background:'var(--color-border)', marginTop:'.75rem', overflow:'hidden' }}>
            <div style={{ width:`${resolutionRate}%`, height:'100%', background:'#10B981', borderRadius:4, transition:'width .6s' }}/>
          </div>
          <p style={{ fontSize:'.78rem', color:'var(--color-text-muted)', marginTop:'.6rem' }}>
            {stats?.resolvedRequests || 0} of {stats?.totalRequests || 0} assigned requests resolved
          </p>
        </div>
        <div className="card">
          <h3 style={{ fontWeight:600, fontSize:'.9rem', marginBottom:'1rem' }}>Attention Needed</h3>
          <div style={{ display:'flex', flexDirection:'column', gap:'.6rem' }}>
            {[
              { icon: Inbox,        label:'New assignments',        value: stats?.openRequests ?? 0,       color:'#F59E0B' },
              { icon: TrendingUp,   label:'In progress',            value: stats?.inProgressRequests ?? 0, color:'#8B5CF6' },
              { icon: AlertTriangle,label:'Overdue / SLA risk',     value: stats?.overdueRequests ?? 0,    color:'#DC2626' },
            ].map(r => (
              <div key={r.label} style={{ display:'flex', alignItems:'center', gap:'.7rem' }}>
                <r.icon size={16} style={{ color:r.color }}/>
                <span style={{ fontSize:'.85rem', flex:1 }}>{r.label}</span>
                <span style={{ fontWeight:700 }}>{r.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
