import { useEffect, useState } from 'react'
import { adminApi } from '../../services/api'
import { useToast } from '../../hooks/useToast'
import ToastContainer from '../../components/common/Toast'
import { Plus, Edit2, Trash2, Building2 } from 'lucide-react'

export default function DepartmentsPage() {
  const { toasts, success, error: showError } = useToast()
  const [depts,   setDepts]   = useState([])
  const [loading, setLoading] = useState(true)
  const [modal,   setModal]   = useState(null) // null | 'create' | dept object
  const [form,    setForm]    = useState({ name:'', description:'', managerId:'' })
  const [saving,  setSaving]  = useState(false)

  const load = () => {
    setLoading(true)
    adminApi.departments.list()
      .then(r => setDepts(r.data))
      .finally(() => setLoading(false))
  }

  useEffect(load, [])

  const openCreate = () => { setForm({ name:'', description:'', managerId:'' }); setModal('create') }
  const openEdit   = (d) => { setForm({ name: d.name, description: d.description || '', managerId: d.manager?.id || '' }); setModal(d) }

  const handleSave = async () => {
    if (!form.name.trim()) { showError('Name is required'); return }
    setSaving(true)
    try {
      if (modal === 'create') {
        await adminApi.departments.create(form)
        success('Department created')
      } else {
        await adminApi.departments.update(modal.id, form)
        success('Department updated')
      }
      setModal(null)
      load()
    } catch (err) { showError(err.response?.data?.message || 'Failed to save') }
    finally { setSaving(false) }
  }

  const handleDeactivate = async (id) => {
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
          <p className="page-subtitle">Manage company departments</p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>
          <Plus size={16}/> Add Department
        </button>
      </div>

      {/* Modal */}
      {modal !== null && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 style={{ fontWeight:600 }}>{modal === 'create' ? 'New Department' : 'Edit Department'}</h3>
              <button className="btn btn-ghost" style={{ padding:'.25rem' }} onClick={() => setModal(null)}>✕</button>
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

      {/* Grid */}
      {loading ? (
        <div style={{ display:'flex', justifyContent:'center', padding:'3rem' }}><div className="spinner" style={{ width:28, height:28 }}/></div>
      ) : depts.length === 0 ? (
        <div className="empty-state"><Building2 size={48}/><p>No departments yet</p></div>
      ) : (
        <div className="grid-3">
          {depts.map(d => (
            <div key={d.id} className="card" style={{ position:'relative' }}>
              <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', marginBottom:'.75rem' }}>
                <div style={{ width:40, height:40, borderRadius:8, background:'var(--color-primary)', color:'#fff', display:'flex', alignItems:'center', justifyContent:'center' }}>
                  <Building2 size={18}/>
                </div>
                <div style={{ display:'flex', gap:'.25rem' }}>
                  <button className="btn btn-ghost" style={{ padding:'.25rem .4rem' }} onClick={() => openEdit(d)}><Edit2 size={13}/></button>
                  {d.isActive && <button className="btn btn-ghost" style={{ padding:'.25rem .4rem', color:'var(--color-danger)' }} onClick={() => handleDeactivate(d.id)}><Trash2 size={13}/></button>}
                </div>
              </div>
              <h3 style={{ fontWeight:600, fontSize:.95+'rem', marginBottom:'.35rem' }}>{d.name}</h3>
              <p style={{ fontSize:'.82rem', color:'var(--color-text-muted)', marginBottom:'.5rem' }}>{d.description || 'No description'}</p>
              {d.manager && <p style={{ fontSize:'.78rem', color:'var(--color-text-muted)' }}>Manager: {d.manager.fullName}</p>}
              <span className={`pill ${d.isActive ? 'pill-resolved' : 'pill-cancelled'}`} style={{ marginTop:'.5rem' }}>{d.isActive ? 'Active' : 'Inactive'}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
