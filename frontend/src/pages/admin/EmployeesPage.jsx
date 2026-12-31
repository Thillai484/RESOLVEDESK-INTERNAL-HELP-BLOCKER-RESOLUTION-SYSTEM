import { useEffect, useState } from 'react'
import { adminApi } from '../../services/api'
import { useToast } from '../../hooks/useToast'
import ToastContainer from '../../components/common/Toast'
import Pagination from '../../components/common/Pagination'
import { Search, UserCheck, UserX, Edit2 } from 'lucide-react'
import { formatDateTime } from '../../utils/formatters'

// Only non-admin roles may be assigned — the single ADMIN per company is
// created via company registration, never through employee management.
const ROLES = ['EMPLOYEE','SUPPORT_AGENT','MANAGER']

export default function EmployeesPage() {
  const { toasts, success, error: showError } = useToast()
  const [employees, setEmployees] = useState([])
  const [page,     setPage]      = useState(0)
  const [total,    setTotal]     = useState(0)
  const [search,   setSearch]    = useState('')
  const [loading,  setLoading]   = useState(true)
  const [editing,  setEditing]   = useState(null)
  const [editForm, setEditForm]  = useState({})
  const [departments, setDepartments] = useState([])

  useEffect(() => {
    adminApi.departments.list()
      .then(r => setDepartments((r.data || []).filter(d => d.isActive !== false)))
      .catch(() => {})
  }, [])

  const load = (p = 0, q = search) => {
    setLoading(true)
    const params = { page: p, size: 20 }
    if (q) params.search = q
    adminApi.employees.list(params)
      .then(r => { setEmployees(r.data.content); setTotal(r.data.totalElements) })
      .finally(() => setLoading(false))
  }

  useEffect(() => { load(0) }, [])

  const handleSearch = (e) => { e.preventDefault(); setPage(0); load(0, search) }

  const toggleActive = async (emp) => {
    try {
      await adminApi.employees.toggleActive(emp.id)
      success(emp.isActive ? 'Employee deactivated' : 'Employee activated')
      load(page)
    } catch { showError('Failed to update') }
  }

  const saveEdit = async () => {
    try {
      await adminApi.employees.update(editing.id, editForm)
      success('Employee updated')
      setEditing(null)
      load(page)
    } catch (err) { showError(err.response?.data?.message || 'Failed to update') }
  }

  return (
    <div className="page-container">
      <ToastContainer toasts={toasts}/>
      <div className="page-header">
        <div>
          <h1 className="page-title">Employees</h1>
          <p className="page-subtitle">{total} total employees</p>
        </div>
      </div>

      {/* Search */}
      <div className="card" style={{ marginBottom:'1.25rem' }}>
        <form onSubmit={handleSearch} style={{ display:'flex', gap:'.75rem', maxWidth:480 }}>
          <div style={{ position:'relative', flex:1 }}>
            <Search size={15} style={{ position:'absolute', left:'.7rem', top:'50%', transform:'translateY(-50%)', color:'var(--color-text-muted)', pointerEvents:'none' }}/>
            <input className="form-input" style={{ paddingLeft:'2.1rem' }} placeholder="Search by name or email…" value={search} onChange={e => setSearch(e.target.value)}/>
          </div>
          <button className="btn btn-primary" type="submit">Search</button>
        </form>
      </div>

      {/* Edit modal */}
      {editing && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 style={{ fontWeight:600 }}>Edit Employee</h3>
              <button className="btn btn-ghost" style={{ padding:'.25rem' }} onClick={() => setEditing(null)}>✕</button>
            </div>
            <div className="modal-body" style={{ display:'flex', flexDirection:'column', gap:'1rem' }}>
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input className="form-input" value={editForm.fullName || ''} onChange={e => setEditForm(f => ({ ...f, fullName: e.target.value }))}/>
              </div>
              {editing.role !== 'ADMIN' && (
                <div className="form-group">
                  <label className="form-label">Role</label>
                  <select className="form-input form-select" value={editForm.role || ''} onChange={e => setEditForm(f => ({ ...f, role: e.target.value }))}>
                    {ROLES.map(r => <option key={r} value={r}>{r.replace('_',' ')}</option>)}
                  </select>
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Department</label>
                <select className="form-input form-select" value={editForm.departmentId || ''} onChange={e => setEditForm(f => ({ ...f, departmentId: e.target.value || null }))}>
                  <option value="">— Unassigned —</option>
                  {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <input className="form-input" value={editForm.phoneNumber || ''} onChange={e => setEditForm(f => ({ ...f, phoneNumber: e.target.value }))}/>
              </div>
              <div className="form-group">
                <label className="form-label">Employee ID</label>
                <input className="form-input" value={editForm.employeeId || ''} onChange={e => setEditForm(f => ({ ...f, employeeId: e.target.value }))}/>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditing(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={saveEdit}>Save Changes</button>
            </div>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="card" style={{ padding:0, overflow:'hidden' }}>
        {loading ? (
          <div style={{ padding:'3rem', display:'flex', justifyContent:'center' }}><div className="spinner" style={{ width:28, height:28 }}/></div>
        ) : (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr><th>Employee</th><th>Email</th><th>Role</th><th>Department</th><th>Status</th><th>Last Login</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {employees.map(e => (
                    <tr key={e.id}>
                      <td style={{ fontWeight:500 }}>
                        <div style={{ display:'flex', alignItems:'center', gap:'.65rem' }}>
                          <div style={{ width:32, height:32, borderRadius:'50%', background:'var(--color-primary)', color:'#fff', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'.85rem', fontWeight:700, flexShrink:0 }}>
                            {e.fullName?.[0]}
                          </div>
                          {e.fullName}
                        </div>
                      </td>
                      <td style={{ fontSize:'.85rem', color:'var(--color-text-muted)' }}>{e.email}</td>
                      <td><span className="pill pill-new">{e.role?.replace('_',' ')}</span></td>
                      <td style={{ fontSize:'.85rem', color:'var(--color-text-muted)' }}>{e.departmentNames?.length ? e.departmentNames.join(', ') : '—'}</td>
                      <td><span className={`pill ${e.isActive ? 'pill-resolved' : 'pill-cancelled'}`}>{e.isActive ? 'Active' : 'Inactive'}</span></td>
                      <td style={{ fontSize:'.8rem', color:'var(--color-text-muted)' }}>{formatDateTime(e.lastLoginAt) || '—'}</td>
                      <td>
                        <div style={{ display:'flex', gap:'.35rem' }}>
                          <button className="btn btn-ghost" style={{ padding:'.3rem .5rem' }}
                            title={`Edit ${e.fullName}`}
                            aria-label={`Edit ${e.fullName}`}
                            onClick={() => { setEditing(e); setEditForm({ fullName: e.fullName, role: e.role, employeeId: e.employeeId, phoneNumber: e.phoneNumber || '', departmentId: e.departmentIds?.[0] || null }) }}>
                            <Edit2 size={14}/>
                          </button>
                          <button className="btn btn-ghost" style={{ padding:'.3rem .5rem', color: e.isActive ? 'var(--color-danger)' : 'var(--color-success)' }}
                            title={e.isActive ? `Deactivate ${e.fullName}` : `Activate ${e.fullName}`}
                            aria-label={e.isActive ? `Deactivate ${e.fullName}` : `Activate ${e.fullName}`}
                            onClick={() => toggleActive(e)}>
                            {e.isActive ? <UserX size={14}/> : <UserCheck size={14}/>}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div style={{ padding:'.75rem' }}>
              <Pagination page={page} totalPages={Math.ceil(total/20)} onPage={p => { setPage(p); load(p) }}/>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
