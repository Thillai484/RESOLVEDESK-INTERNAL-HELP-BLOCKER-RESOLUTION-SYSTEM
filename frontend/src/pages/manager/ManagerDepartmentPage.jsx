import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { directoryApi, requestsApi } from '../../services/api'
import { Building2, Users, Ticket, ArrowRight } from 'lucide-react'

export default function ManagerDepartmentPage() {
  const [departments, setDepartments] = useState([])
  const [stats, setStats] = useState({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    directoryApi.myDepartments()
      .then(async (r) => {
        const depts = r.data || []
        setDepartments(depts)
        const entries = await Promise.all(depts.map(async (d) => {
          try {
            const [reqs, members] = await Promise.all([
              requestsApi.list({ departmentId: d.id, size: 1 }),
              directoryApi.departmentMembers(d.id).catch(() => ({ data: [] })),
            ])
            return [d.id, { requests: reqs.data.totalElements, members: (members.data || []).length }]
          } catch { return [d.id, { requests: 0, members: 0 }] }
        }))
        setStats(Object.fromEntries(entries))
      })
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="page-container"><div style={{ display:'flex', justifyContent:'center', padding:'3rem' }}><div className="spinner" style={{ width:32, height:32 }}/></div></div>

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Department Overview</h1>
          <p className="page-subtitle">Departments you manage and their workload</p>
        </div>
      </div>

      {departments.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <Building2 size={48}/>
            <p>No departments assigned to you yet</p>
            <p style={{ fontSize:'.85rem', color:'var(--color-text-muted)' }}>
              Ask your administrator to assign you to a department.
            </p>
          </div>
        </div>
      ) : (
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(300px,1fr))', gap:'1.25rem' }}>
          {departments.map(d => {
            const s = stats[d.id] || {}
            return (
              <div key={d.id} className="card">
                <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', marginBottom:'1rem' }}>
                  <div style={{ display:'flex', alignItems:'center', gap:'.75rem' }}>
                    <div className="stat-card-icon" style={{ color:'var(--color-primary)', background:'rgba(27,58,107,.08)', width:42, height:42 }}>
                      <Building2 size={20}/>
                    </div>
                    <div>
                      <div style={{ fontWeight:700 }}>{d.name}</div>
                      {d.description && <div style={{ fontSize:'.78rem', color:'var(--color-text-muted)' }}>{d.description}</div>}
                    </div>
                  </div>
                </div>
                <div style={{ display:'flex', gap:'1.5rem', marginBottom:'1rem' }}>
                  <span style={{ fontSize:'.85rem', color:'var(--color-text-muted)' }}>
                    <Users size={13} style={{ display:'inline', marginRight:4 }}/>
                    <strong>{s.members ?? '…'}</strong> members
                  </span>
                  <span style={{ fontSize:'.85rem', color:'var(--color-text-muted)' }}>
                    <Ticket size={13} style={{ display:'inline', marginRight:4 }}/>
                    <strong>{s.requests ?? '…'}</strong> requests
                  </span>
                </div>
                <div style={{ display:'flex', gap:'.6rem' }}>
                  <Link to={`/manager/team?dept=${d.id}`} className="btn btn-secondary btn-sm" style={{ flex:1, textAlign:'center' }}>
                    <Users size={13}/> Team
                  </Link>
                  <Link to={`/requests?departmentId=${d.id}`} className="btn btn-primary btn-sm" style={{ flex:1, textAlign:'center' }}>
                    Requests <ArrowRight size={13}/>
                  </Link>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
