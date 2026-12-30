import { useEffect, useState } from 'react'
import { adminApi } from '../../services/api'
import Pagination from '../../components/common/Pagination'
import { Shield } from 'lucide-react'
import { formatDateTime } from '../../utils/formatters'

export default function AuditLogsPage() {
  const [logs,    setLogs]    = useState([])
  const [page,    setPage]    = useState(0)
  const [total,   setTotal]   = useState(0)
  const [loading, setLoading] = useState(true)

  const load = (p = 0) => {
    setLoading(true)
    adminApi.auditLogs({ page: p, size: 50 })
      .then(r => { setLogs(r.data.content); setTotal(r.data.totalElements) })
      .finally(() => setLoading(false))
  }

  useEffect(() => { load(0) }, [])

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Audit Logs</h1>
          <p className="page-subtitle">{total} total events</p>
        </div>
      </div>

      <div className="card" style={{ padding:0, overflow:'hidden' }}>
        {loading ? (
          <div style={{ padding:'3rem', display:'flex', justifyContent:'center' }}><div className="spinner" style={{ width:28, height:28 }}/></div>
        ) : logs.length === 0 ? (
          <div className="empty-state"><Shield size={48}/><p>No audit events</p></div>
        ) : (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Action</th><th>Performed By</th><th>Entity</th><th>Details</th><th>Time</th></tr></thead>
                <tbody>
                  {logs.map(l => (
                    <tr key={l.id}>
                      <td><span style={{ fontWeight:500 }}>{l.action}</span></td>
                      <td style={{ fontSize:'.85rem' }}>{l.performedBy?.fullName || '—'}</td>
                      <td style={{ fontSize:'.8rem', color:'var(--color-text-muted)', fontFamily:'monospace' }}>{l.entityType}</td>
                      <td style={{ fontSize:'.8rem', color:'var(--color-text-muted)', maxWidth:300 }}>
                        <div className="truncate">{l.details || '—'}</div>
                      </td>
                      <td style={{ fontSize:'.78rem', color:'var(--color-text-muted)', whiteSpace:'nowrap' }}>{formatDateTime(l.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div style={{ padding:'.75rem' }}>
              <Pagination page={page} totalPages={Math.ceil(total/50)} onPage={p => { setPage(p); load(p) }}/>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
