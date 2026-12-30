import { Link } from 'react-router-dom'
import StatusBadge from '../../components/common/StatusBadge'
import PriorityBadge from '../../components/common/PriorityBadge'
import { formatDate } from '../../utils/formatters'

export default function RecentRequests({ requests, loading }) {
  if (loading) {
    return <div style={{ display:'flex', justifyContent:'center', padding:'2rem' }}><div className="spinner" style={{ width:24, height:24 }}/></div>
  }
  if (!requests?.length) {
    return <div className="empty-state" style={{ padding:'2rem' }}><p>No requests yet</p></div>
  }
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr><th>Request</th><th>Title</th><th>Priority</th><th>Status</th><th>Created</th></tr>
        </thead>
        <tbody>
          {requests.map(r => (
            <tr key={r.id}>
              <td style={{ fontWeight:600, fontSize:'.82rem' }}>
                <Link to={`/requests/${r.id}`} style={{ color:'var(--color-primary)' }}>{r.requestNumber}</Link>
              </td>
              <td style={{ maxWidth:220, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{r.title}</td>
              <td><PriorityBadge priority={r.priority}/></td>
              <td><StatusBadge status={r.status}/></td>
              <td style={{ fontSize:'.8rem', color:'var(--color-text-muted)' }}>{formatDate(r.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
