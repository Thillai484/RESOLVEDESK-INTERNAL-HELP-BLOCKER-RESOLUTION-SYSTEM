import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Plus, Search, Filter, ChevronDown } from 'lucide-react'
import { requestsApi } from '../../services/api'
import StatusBadge from '../../components/common/StatusBadge'
import PriorityBadge from '../../components/common/PriorityBadge'
import Pagination from '../../components/common/Pagination'
import { formatDateTime } from '../../utils/formatters'
import { useAuth } from '../../context/AuthContext'

const STATUSES  = ['NEW','ASSIGNED','IN_PROGRESS','WAITING_FOR_EMPLOYEE','RESOLVED','CLOSED','REOPENED','CANCELLED']
const PRIORITIES = ['LOW','MEDIUM','HIGH','CRITICAL']
const ROLE_LABEL = { ADMIN:'Admin', MANAGER:'Manager', SUPPORT_AGENT:'Support Agent', EMPLOYEE:'Employee' }

export default function RequestsPage() {
  const { isEmployee, isAgent } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [requests, setRequests] = useState([])
  const [total,    setTotal]    = useState(0)
  const [page,     setPage]     = useState(0)
  const [loading,  setLoading]  = useState(true)
  const [search,   setSearch]   = useState(searchParams.get('search') || '')
  const [status,   setStatus]   = useState(searchParams.get('status') || '')
  const [priority, setPriority] = useState(searchParams.get('priority') || '')
  const mine       = searchParams.get('view') === 'mine' || searchParams.get('mine') === '1'
  const statusesParam = searchParams.get('statuses') || ''
  const history    = searchParams.get('history') === '1'

  const totalPages = Math.ceil(total / 20)

  const load = (p = 0) => {
    setLoading(true)
    const params = { page: p, size: 20 }
    if (search)         params.search   = search
    if (status)         params.status   = status
    if (priority)       params.priority = priority
    if (statusesParam)      params.statuses = statusesParam
    // history=1 shows ALL of the user's requests (no status filter)
    if (mine && isAgent) params.mine    = true
    requestsApi.list(params)
      .then(r => { setRequests(r.data.content); setTotal(r.data.totalElements) })
      .catch(console.error)
      .finally(() => setLoading(false))
  }

  // Keep filters in sync when navigating between role-specific views
  // (e.g. /requests?view=mine → /requests?status=NEW)
  useEffect(() => {
    setStatus(searchParams.get('status') || '')
    setPriority(searchParams.get('priority') || '')
    setSearch(searchParams.get('search') || '')
    setPage(0)
  }, [searchParams])

  useEffect(() => { load(0) }, [status, priority, mine, statusesParam, history])

  const handleSearch = (e) => {
    e.preventDefault()
    load(0)
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">
            {history ? 'Request History'
              : statusesParam === 'RESOLVED,CLOSED' ? 'Resolved Requests'
              : isEmployee ? 'My Requests' : 'Requests'}
          </h1>
          <p className="page-subtitle">
            {history ? 'All requests you have submitted'
              : statusesParam === 'RESOLVED,CLOSED' ? 'Completed requests (resolved and closed)'
              : mine ? 'Requests assigned to you'
              : isEmployee ? 'Your support requests' : 'All support requests'}
          </p>
        </div>
        {isEmployee && (
          <button className="btn btn-primary" onClick={() => navigate('/requests/new')}>
            <Plus size={16}/> New Request
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="card" style={{ marginBottom:'1.25rem' }}>
        <div style={{ display:'flex', gap:'.75rem', flexWrap:'wrap', alignItems:'center' }}>
          <form onSubmit={handleSearch} style={{ display:'flex', flex:1, minWidth:220, gap:'.5rem' }}>
            <div style={{ position:'relative', flex:1 }}>
              <Search size={15} style={{ position:'absolute', left:'.7rem', top:'50%', transform:'translateY(-50%)', color:'var(--color-text-muted)', pointerEvents:'none' }}/>
              <input
                className="form-input"
                style={{ paddingLeft:'2.1rem' }}
                placeholder="Search by title or ID…"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
            <button className="btn btn-primary" type="submit">Search</button>
          </form>

          <select className="form-input form-select" style={{ width:160 }} value={status} onChange={e => setStatus(e.target.value)}>
            <option value="">All Statuses</option>
            {STATUSES.map(s => <option key={s} value={s}>{s.replace(/_/g,' ')}</option>)}
          </select>

          <select className="form-input form-select" style={{ width:150 }} value={priority} onChange={e => setPriority(e.target.value)}>
            <option value="">All Priorities</option>
            {PRIORITIES.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="card" style={{ padding:0, overflow:'hidden' }}>
        {loading ? (
          <div style={{ padding:'3rem', display:'flex', justifyContent:'center' }}><div className="spinner" style={{ width:28, height:28 }}/></div>
        ) : requests.length === 0 ? (
          <div className="empty-state">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}><path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/></svg>
            <p>No requests found</p>
          </div>
        ) : (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Title</th>
                    <th>Department</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th>Assigned To</th>
                    <th>Created</th>
                  </tr>
                </thead>
                <tbody>
                  {requests.map(r => (
                    <tr key={r.id} style={{ cursor:'pointer' }} onClick={() => navigate(`/requests/${r.id}`)}>
                      <td><span style={{ fontFamily:'monospace', fontSize:'.8rem', color:'var(--color-primary)' }}>{r.requestNumber}</span></td>
                      <td style={{ maxWidth:280 }}>
                        <div className="truncate" style={{ fontWeight:500 }}>{r.title}</div>
                      </td>
                      <td style={{ color:'var(--color-text-muted)', fontSize:'.85rem' }}>{r.department?.name || '—'}</td>
                      <td><PriorityBadge priority={r.priority}/></td>
                      <td><StatusBadge status={r.status}/></td>
                      <td style={{ color:'var(--color-text-muted)', fontSize:'.85rem' }}>
                        {r.assignedTo ? (
                          <span>
                            {r.assignedTo.fullName}
                            <span style={{ display:'block', fontSize:'.72rem', color:'var(--color-text-light)' }}>
                              {ROLE_LABEL[r.assignedTo.role] || r.assignedTo.role}
                            </span>
                          </span>
                        ) : (
                          <span style={{ color:'var(--color-text-light)', fontStyle:'italic' }}>Unassigned</span>
                        )}
                      </td>
                      <td style={{ color:'var(--color-text-muted)', fontSize:'.8rem', whiteSpace:'nowrap' }}>{formatDateTime(r.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div style={{ padding:'.75rem 1rem' }}>
              <Pagination page={page} totalPages={totalPages} onPage={p => { setPage(p); load(p) }}/>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
