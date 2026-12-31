import { useEffect, useState } from 'react'
import { adminApi, directoryApi } from '../../services/api'
import { useToast } from '../../hooks/useToast'
import ToastContainer from '../../components/common/Toast'
import { Plus, Edit2, Trash2, Building2, Users, Mail, Phone, X, ArrowRight, BadgeInfo } from 'lucide-react'

const ROLE_COLORS = {
  ADMIN:         { bg: 'rgba(197,160,89,0.16)', color: '#9C762B' },
  MANAGER:       { bg: 'rgba(21,58,117,0.12)',  color: '#153A75' },
  SUPPORT_AGENT: { bg: 'rgba(20,122,123,0.12)', color: '#147A7B' },
  EMPLOYEE:      { bg: 'rgba(30,111,92,0.12)',  color: '#1E6F5C' },
}

export default function DepartmentsPage() {
  const { toasts, success, error: showError } = useToast()
  const [depts,        setDepts]        = useState([])
  const [memberCounts, setMemberCounts] = useState({})
  const [loading,      setLoading]      = useState(true)
  const [modal,        setModal]        = useState(null) // null | 'create' | dept object
  const [form,         setForm]         = useState({ name:'', description:'', managerId:'' })
  const [saving,       setSaving]       = useState(false)

  // Admin-only Department Members Drawer / Modal
  const [selectedDept,   setSelectedDept]   = useState(null)
  const [members,        setMembers]        = useState([])
  const [loadingMembers, setLoadingMembers] = useState(false)
  const [membersError,   setMembersError]   = useState(null)

  const load = () => {
    setLoading(true)
    adminApi.departments.list()
      .then(async r => {
        const list = r.data || []
        setDepts(list)
        // Load member counts for each department card
        const entries = await Promise.all(list.map(async d => {
          try {
            const mr = await directoryApi.departmentMembers(d.id)
            return [d.id, (mr.data || []).length]
          } catch { return [d.id, 0] }
        }))
        setMemberCounts(Object.fromEntries(entries))
      })
      .finally(() => setLoading(false))
  }

  useEffect(load, [])

  const openDepartmentMembers = async (dept) => {
    setSelectedDept(dept)
    setMembers([])
    setMembersError(null)
    setLoadingMembers(true)
    try {
      const r = await directoryApi.departmentMembers(dept.id)
      const list = r.data || []
      setMembers(list)
      setMemberCounts(prev => ({ ...prev, [dept.id]: list.length }))
    } catch (err) {
      setMembersError(err.response?.data?.message || 'Could not load department employees.')
    } finally {
      setLoadingMembers(false)
    }
  }

  const openCreate = () => { setForm({ name:'', description:'', managerId:'' }); setModal('create') }
  const openEdit   = (e, d) => {
    e.stopPropagation()
    setForm({ name: d.name, description: d.description || '', managerId: d.manager?.id || '' })
    setModal(d)
  }

  const handleSave = async () => {
    if (!form.name.trim()) { showError('Name is required'); return }
    setSaving(true)
    try {
      const payload = { ...form, managerId: form.managerId || null }
      if (modal === 'create') {
        await adminApi.departments.create(payload)
        success('Department created')
      } else {
        await adminApi.departments.update(modal.id, payload)
        success('Department updated')
      }
      setModal(null)
      load()
    } catch (err) { showError(err.response?.data?.message || 'Failed to save') }
    finally { setSaving(false) }
  }

  const handleDeactivate = async (e, id) => {
    e.stopPropagation()
    try {
      await adminApi.departments.deactivate(id)
      success('Department deactivated')
      load()
    } catch { showError('Failed to deactivate') }
  }

  return (
    <div className="page-container">
      <ToastContainer toasts={toasts}/>
      <div className="page-header">
        <div>
          <h1 className="page-title">Departments</h1>
          <p className="page-subtitle">Click any department to view its employees and details</p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>
          <Plus size={16}/> Add Department
        </button>
      </div>

      {/* Create / Edit Modal */}
      {modal !== null && (
        <div className="modal-overlay" onClick={() => setModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 style={{ fontWeight:700 }}>{modal === 'create' ? 'New Department' : 'Edit Department'}</h3>
              <button className="btn btn-ghost" style={{ padding:'.25rem' }} onClick={() => setModal(null)} aria-label="Close">
                <X size={16}/>
              </button>
            </div>
            <div className="modal-body" style={{ display:'flex', flexDirection:'column', gap:'1rem' }}>
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. IT Support"/>
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-input form-textarea" rows={3} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Optional description"/>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? <span className="spinner" style={{ width:14, height:14 }}/> : null}
                {saving ? 'Saving…' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Admin-Only Department Employees Modal */}
      {selectedDept && (
        <div className="modal-overlay" onClick={() => setSelectedDept(null)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 680 }}>
            <div className="modal-header">
              <div style={{ display:'flex', alignItems:'center', gap:'.75rem' }}>
                <div style={{
                  width: 40, height: 40, borderRadius: 10,
                  background: 'linear-gradient(135deg, #0D244A, #153A75)',
                  border: '1px solid rgba(197,160,89,0.4)',
                  color: '#E6CA8A', display:'flex', alignItems:'center', justifyContent:'center',
                }}>
                  <Building2 size={18}/>
                </div>
                <div>
                  <h3 style={{ fontWeight:700, fontSize:'1.05rem', margin:0 }}>{selectedDept.name}</h3>
                  <p style={{ fontSize:'.78rem', color:'var(--color-text-muted)', margin:0 }}>
                    {selectedDept.description || 'Department employee directory'} · {members.length} member{members.length !== 1 ? 's' : ''}
                  </p>
                </div>
              </div>
              <button className="btn btn-ghost" style={{ padding:'.25rem' }} onClick={() => setSelectedDept(null)} aria-label="Close">
                <X size={17}/>
              </button>
            </div>

            <div className="modal-body" style={{ padding: members.length ? '0' : '1.5rem' }}>
              {loadingMembers ? (
                <div style={{ display:'flex', justifyContent:'center', padding:'2.5rem' }}>
                  <div className="spinner" style={{ width:26, height:26 }}/>
                </div>
              ) : membersError ? (
                <p style={{ color:'var(--color-danger)', textAlign:'center', fontSize:'.9rem' }}>{membersError}</p>
              ) : members.length === 0 ? (
                <div className="empty-state" style={{ padding:'2rem 1rem' }}>
                  <Users size={40}/>
                  <p style={{ fontWeight:600 }}>No employees assigned to {selectedDept.name}</p>
                  <p style={{ fontSize:'.8rem', color:'var(--color-text-muted)' }}>
                    Assign employees to this department from Employee Management or when sending an invitation.
                  </p>
                </div>
              ) : (
                <div className="table-wrap">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Employee</th>
                        <th>Role</th>
                        <th>Contact</th>
                        <th>Emp ID</th>
                      </tr>
                    </thead>
                    <tbody>
                      {members.map(m => {
                        const rc = ROLE_COLORS[m.role] || ROLE_COLORS.EMPLOYEE
                        return (
                          <tr key={m.id}>
                            <td>
                              <div style={{ display:'flex', alignItems:'center', gap:'.65rem' }}>
                                {m.avatarUrl ? (
                                  <img src={m.avatarUrl} alt="" style={{ width:34, height:34, borderRadius:'50%', objectFit:'cover', border:'1.5px solid var(--color-gold)' }}/>
                                ) : (
                                  <div style={{
                                    width:34, height:34, borderRadius:'50%',
                                    background:'linear-gradient(135deg, #0D244A, #153A75)',
                                    color:'#E6CA8A', fontWeight:700, fontSize:'.82rem',
                                    display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0,
                                  }}>
                                    {m.fullName?.[0] || 'U'}
                                  </div>
                                )}
                                <span style={{ fontWeight:600 }}>{m.fullName}</span>
                              </div>
                            </td>
                            <td>
                              <span className="pill" style={{ background: rc.bg, color: rc.color }}>
                                {m.role?.replace(/_/g, ' ')}
                              </span>
                            </td>
                            <td>
                              <div style={{ fontSize:'.8rem', color:'var(--color-text-muted)', display:'flex', flexDirection:'column', gap:'.15rem' }}>
                                <span style={{ display:'inline-flex', alignItems:'center', gap:'.3rem' }}>
                                  <Mail size={11}/> {m.email}
                                </span>
                                {m.phoneNumber && (
                                  <span style={{ display:'inline-flex', alignItems:'center', gap:'.3rem' }}>
                                    <Phone size={11}/> {m.phoneNumber}
                                  </span>
                                )}
                              </div>
                            </td>
                            <td style={{ fontSize:'.8rem', color:'var(--color-text-muted)', fontFamily:'monospace' }}>
                              {m.employeeId || '—'}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setSelectedDept(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* Department Cards Grid */}
      {loading ? (
        <div style={{ display:'flex', justifyContent:'center', padding:'3rem' }}><div className="spinner" style={{ width:28, height:28 }}/></div>
      ) : depts.length === 0 ? (
        <div className="empty-state"><Building2 size={48}/><p>No departments yet</p></div>
      ) : (
        <div className="grid-3">
          {depts.map(d => {
            const count = memberCounts[d.id]
            return (
              <div
                key={d.id}
                className="card"
                role="button"
                tabIndex={0}
                onClick={() => openDepartmentMembers(d)}
                onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDepartmentMembers(d) } }}
                style={{
                  position:'relative',
                  cursor:'pointer',
                  display:'flex',
                  flexDirection:'column',
                  gap:'.35rem',
                  transition:'transform .2s var(--ease-royal), border-color .2s ease, box-shadow .2s ease',
                }}
              >
                <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', marginBottom:'.55rem' }}>
                  <div style={{
                    width:42, height:42, borderRadius:11,
                    background:'linear-gradient(135deg, #0D244A, #153A75)',
                    border:'1px solid rgba(197,160,89,0.35)',
                    color:'#E6CA8A', display:'flex', alignItems:'center', justifyContent:'center',
                  }}>
                    <Building2 size={18}/>
                  </div>
                  <div style={{ display:'flex', gap:'.25rem' }}>
                    <button className="btn btn-ghost" style={{ padding:'.28rem .42rem' }} title={`Edit ${d.name}`} aria-label={`Edit ${d.name}`} onClick={e => openEdit(e, d)}>
                      <Edit2 size={13}/>
                    </button>
                    {d.isActive && (
                      <button className="btn btn-ghost" style={{ padding:'.28rem .42rem', color:'var(--color-danger)' }} title={`Deactivate ${d.name}`} aria-label={`Deactivate ${d.name}`} onClick={e => handleDeactivate(e, d.id)}>
                        <Trash2 size={13}/>
                      </button>
                    )}
                  </div>
                </div>

                <h3 style={{ fontWeight:700, fontSize:'.98rem' }}>{d.name}</h3>
                <p style={{ fontSize:'.82rem', color:'var(--color-text-muted)', marginBottom:'.35rem', flex:1 }}>
                  {d.description || 'No description'}
                </p>
                {d.manager && (
                  <p style={{ fontSize:'.76rem', color:'var(--color-text-muted)', display:'flex', alignItems:'center', gap:'.3rem' }}>
                    <BadgeInfo size={12}/> Manager: <strong style={{ color:'var(--color-text)' }}>{d.manager.fullName}</strong>
                  </p>
                )}

                <div style={{
                  display:'flex', alignItems:'center', justifyContent:'space-between',
                  marginTop:'.65rem', paddingTop:'.65rem', borderTop:'1px solid var(--color-border)',
                }}>
                  <div style={{ display:'flex', alignItems:'center', gap:'.5rem' }}>
                    <span className={`pill ${d.isActive ? 'pill-resolved' : 'pill-cancelled'}`}>
                      {d.isActive ? 'Active' : 'Inactive'}
                    </span>
                    <span style={{ fontSize:'.78rem', color:'var(--color-text-muted)', display:'inline-flex', alignItems:'center', gap:'.3rem' }}>
                      <Users size={12}/> {count ?? '…'} member{count === 1 ? '' : 's'}
                    </span>
                  </div>
                  <span style={{ fontSize:'.76rem', fontWeight:600, color:'var(--color-gold)', display:'inline-flex', alignItems:'center', gap:'.2rem' }}>
                    View <ArrowRight size={12}/>
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
