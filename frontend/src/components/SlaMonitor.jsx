import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { requestsApi } from '../services/api'
import { slaApi } from '../services/slaApi'
import StatusBadge from './common/StatusBadge'
import PriorityBadge from './common/PriorityBadge'
import Pagination from './common/Pagination'
import { formatDateTime } from '../utils/formatters'
import { Clock, AlertTriangle, CheckCircle } from 'lucide-react'

const SLA_PILL = {
  ON_TRACK:             'pill-resolved',
  APPROACHING_DEADLINE: 'pill-new',
  BREACHED:             'pill-cancelled',
}

/** Lists requests (role-scoped by backend) enriched with live SLA status. */
export default function SlaMonitor({ title, subtitle, listParams = {}, pageSize = 20 }) {
  const navigate = useNavigate()
  const [requests, setRequests] = useState([])
  const [slaMap, setSlaMap]     = useState({})
  const [total, setTotal]       = useState(0)
  const [page, setPage]         = useState(0)
  const [loading, setLoading]   = useState(true)

  const load = (p = 0) => {
    setLoading(true)
    requestsApi.list({ page: p, size: pageSize, ...listParams })
      .then(async (r) => {
        const items = r.data.content || []
        setRequests(items)
        setTotal(r.data.totalElements || 0)
        const entries = await Promise.all(items.map(async (req) => {
          try {
            const s = await slaApi.getRequestSla(req.id)
            return [req.id, s.data]
          } catch { return [req.id, null] }
        }))
        setSlaMap(Object.fromEntries(entries))
      })
      .catch(console.error)
      .finally(() => setLoading(false))
  }

  useEffect(() => { load(0) }, [JSON.stringify(listParams)])

  const slaIcon = (st) => st === 'BREACHED'
    ? <AlertTriangle size={14} style={{ color:'var(--color-danger)' }}/>
    : st === 'APPROACHING_DEADLINE'
      ? <Clock size={14} style={{ color:'var(--color-warning)' }}/>
      : <CheckCircle size={14} style={{ color:'#16a34a' }}/>

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">{title}</h1>
          <p className="page-subtitle">{subtitle}</p>
        </div>
      </div>

      <div className="card" style={{ padding:0, overflow:'hidden' }}>
        {loading ? (
          <div style={{ padding:'3rem', display:'flex', justifyContent:'center' }}><div className="spinner" style={{ width:28, height:28 }}/></div>
        ) : requests.length === 0 ? (
          <div className="empty-state"><Clock size={48}/><p>No requests to monitor</p></div>
        ) : (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr><th>ID</th><th>Title</th><th>Priority</th><th>Status</th><th>SLA</th><th>Due</th><th>Remaining</th></tr>
                </thead>
                <tbody>
                  {requests.map(r => {
                    const sla = slaMap[r.id]
                    return (
                      <tr key={r.id} style={{ cursor:'pointer' }} onClick={() => navigate(`/requests/${r.id}`)}>
                        <td><span style={{ fontFamily:'monospace', fontSize:'.8rem', color:'var(--color-primary)' }}>{r.requestNumber}</span></td>
                        <td style={{ maxWidth:240 }}>
                          <Link to={`/requests/${r.id}`} style={{ fontWeight:500, color:'inherit', textDecoration:'none' }}
                            onClick={e => e.stopPropagation()}>{r.title}</Link>
                        </td>
                        <td><PriorityBadge priority={r.priority}/></td>
                        <td><StatusBadge status={r.status}/></td>
                        <td>
                          {sla ? (
                            <span className={`pill ${SLA_PILL[sla.status] || ''}`} style={{ display:'inline-flex', alignItems:'center', gap:4 }}>
                              {slaIcon(sla.status)} {sla.status?.replace(/_/g,' ')}
                            </span>
                          ) : '—'}
                        </td>
                        <td style={{ fontSize:'.8rem', color:'var(--color-text-muted)', whiteSpace:'nowrap' }}>{formatDateTime(sla?.dueDate || r.dueDate)}</td>
                        <td style={{ fontSize:'.8rem', whiteSpace:'nowrap' }}>
                          {sla?.minutesRemaining != null
                            ? sla.isBreached
                              ? <span style={{ color:'var(--color-danger)', fontWeight:600 }}>Overdue by {Math.abs(Math.floor(sla.minutesRemaining/60))}h</span>
                              : `${Math.floor(sla.minutesRemaining/60)}h ${sla.minutesRemaining % 60}m`
                            : '—'}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <div style={{ padding:'.75rem 1rem' }}>
              <Pagination page={page} totalPages={Math.ceil(total/pageSize)} onPage={p => { setPage(p); load(p) }}/>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
