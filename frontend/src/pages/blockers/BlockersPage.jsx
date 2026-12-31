import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertTriangle, TrendingUp, Users } from 'lucide-react'
import { blockersApi } from '../../services/api'
import PriorityBadge from '../../components/common/PriorityBadge'
import Pagination from '../../components/common/Pagination'
import { formatDate } from '../../utils/formatters'
import StatCard from '../../components/common/StatCard'
import { useAuth } from '../../context/AuthContext'

const STATUS_COLORS = { ACTIVE:'pill-critical', ESCALATED:'pill-high', MITIGATED:'pill-medium', RESOLVED:'pill-resolved' }

export default function BlockersPage() {
  const navigate = useNavigate()
  const { isEmployee } = useAuth()
  const [blockers, setBlockers]  = useState([])
  const [analysis, setAnalysis]  = useState(null)
  const [page,     setPage]      = useState(0)
  const [total,    setTotal]     = useState(0)
  const [loading,  setLoading]   = useState(true)

  useEffect(() => {
    setLoading(true)
    Promise.all([
      blockersApi.list({ page, size: 20 }),
      blockersApi.impactAnalysis(),
    ]).then(([bRes, aRes]) => {
      setBlockers(bRes.data.content)
      setTotal(bRes.data.totalElements)
      setAnalysis(aRes.data)
    }).finally(() => setLoading(false))
  }, [page])

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Blockers</h1>
          <p className="page-subtitle">Track and resolve workplace blockers</p>
        </div>
        {isEmployee && (
          <button className="btn btn-primary" onClick={() => navigate('/blockers/new')}>
            Report Blocker
          </button>
        )}
      </div>

      {/* Impact Analysis */}
      {analysis && (
        <div className="grid-4" style={{ marginBottom:'1.5rem' }}>
          <StatCard icon={<AlertTriangle size={20}/>} label="Active Blockers"     value={analysis.activeBlockers}        color="#EF4444"/>
          <StatCard icon={<AlertTriangle size={20}/>} label="Critical Blockers"   value={analysis.criticalBlockers}      color="#DC2626"/>
          <StatCard icon={<TrendingUp    size={20}/>} label="Escalated"           value={analysis.escalatedBlockers}     color="#F97316"/>
          <StatCard icon={<Users         size={20}/>} label="Affected Employees"  value={analysis.totalAffectedEmployees} color="#8B5CF6"/>
        </div>
      )}

      {/* Blockers Table */}
      <div className="card" style={{ padding:0, overflow:'hidden' }}>
        {loading ? (
          <div style={{ padding:'3rem', display:'flex', justifyContent:'center' }}><div className="spinner" style={{ width:28, height:28 }}/></div>
        ) : blockers.length === 0 ? (
          <div className="empty-state">
            <AlertTriangle size={48}/>
            <p>No blockers reported</p>
          </div>
        ) : (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Department</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th>Affected</th>
                    <th>Start Date</th>
                    <th>Reported By</th>
                  </tr>
                </thead>
                <tbody>
                  {blockers.map(b => (
                    <tr key={b.id} style={{ cursor:'pointer' }} onClick={() => navigate(`/blockers/${b.id}`)}>
                      <td style={{ fontWeight:500, maxWidth:280 }}>
                        <div className="truncate">{b.title}</div>
                      </td>
                      <td style={{ fontSize:'.85rem', color:'var(--color-text-muted)' }}>{b.affectedDepartment?.name || '—'}</td>
                      <td><PriorityBadge priority={b.priority}/></td>
                      <td><span className={`pill ${STATUS_COLORS[b.status] || 'pill-medium'}`}>{b.status === 'RESOLVED' ? 'Completed' : b.status}</span></td>
                      <td style={{ fontSize:'.85rem' }}>{b.affectedEmployeesCount} employees</td>
                      <td style={{ fontSize:'.8rem', color:'var(--color-text-muted)' }}>{formatDate(b.startDate)}</td>
                      <td style={{ fontSize:'.85rem' }}>{b.reportedBy?.fullName}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div style={{ padding:'.75rem' }}>
              <Pagination page={page} totalPages={Math.ceil(total/20)} onPage={setPage}/>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
