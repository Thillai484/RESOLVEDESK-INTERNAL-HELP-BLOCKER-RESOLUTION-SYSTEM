import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { blockersApi, adminApi } from '../../services/api'
import { useToast } from '../../hooks/useToast'
import ToastContainer from '../../components/common/Toast'
import { ChevronLeft } from 'lucide-react'

export default function NewBlockerPage() {
  const navigate = useNavigate()
  const { toasts, success, error: showError } = useToast()
  const [depts,   setDepts]   = useState([])
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({
    title:'', description:'', affectedDepartmentId:'', affectedEmployeesCount:1,
    affectedProject:'', affectedProcess:'', startDate:'', durationDays:'',
    priority:'MEDIUM', impactDescription:'',
  })

  useEffect(() => {
    adminApi.departments.list().then(r => setDepts(r.data)).catch(() => {})
  }, [])

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.title.trim() || !form.affectedDepartmentId) {
      showError('Title and Department are required'); return
    }
    setLoading(true)
    try {
      const res = await blockersApi.create({
        ...form,
        affectedEmployeesCount: parseInt(form.affectedEmployeesCount) || 0,
        durationDays: form.durationDays ? parseInt(form.durationDays) : null,
        startDate: form.startDate || null,
      })
      success('Blocker reported')
      setTimeout(() => navigate(`/blockers/${res.data.id}`), 800)
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to report blocker')
    } finally { setLoading(false) }
  }

  return (
    <div className="page-container" style={{ maxWidth:720 }}>
      <ToastContainer toasts={toasts}/>
      <div style={{ marginBottom:'1.5rem' }}>
        <button className="btn btn-ghost" onClick={() => navigate('/blockers')} style={{ marginBottom:'.75rem', paddingLeft:0 }}>
          <ChevronLeft size={16}/> Back
        </button>
        <h1 className="page-title">Report a Blocker</h1>
        <p className="page-subtitle">Document a workplace blocker affecting your team</p>
      </div>

      <form className="card" onSubmit={handleSubmit} style={{ display:'flex', flexDirection:'column', gap:'1.1rem' }}>
        <div className="form-group">
          <label className="form-label">Title <span style={{ color:'var(--color-danger)' }}>*</span></label>
          <input className="form-input" value={form.title} onChange={e => set('title', e.target.value)} placeholder="Brief title of the blocker" required/>
        </div>

        <div className="form-group">
          <label className="form-label">Description</label>
          <textarea className="form-input form-textarea" rows={4} value={form.description} onChange={e => set('description', e.target.value)} placeholder="Describe the blocker in detail…"/>
        </div>

        <div className="grid-2">
          <div className="form-group">
            <label className="form-label">Affected Department <span style={{ color:'var(--color-danger)' }}>*</span></label>
            <select className="form-input form-select" value={form.affectedDepartmentId} onChange={e => set('affectedDepartmentId', e.target.value)} required>
              <option value="">Select department</option>
              {depts.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Priority</label>
            <select className="form-input form-select" value={form.priority} onChange={e => set('priority', e.target.value)}>
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="CRITICAL">Critical</option>
            </select>
          </div>
        </div>

        <div className="grid-2">
          <div className="form-group">
            <label className="form-label">Affected Employees</label>
            <input className="form-input" type="number" min={0} value={form.affectedEmployeesCount} onChange={e => set('affectedEmployeesCount', e.target.value)}/>
          </div>
          <div className="form-group">
            <label className="form-label">Start Date</label>
            <input className="form-input" type="date" value={form.startDate} onChange={e => set('startDate', e.target.value)}/>
          </div>
        </div>

        <div className="grid-2">
          <div className="form-group">
            <label className="form-label">Affected Project</label>
            <input className="form-input" value={form.affectedProject} onChange={e => set('affectedProject', e.target.value)} placeholder="Project name (optional)"/>
          </div>
          <div className="form-group">
            <label className="form-label">Duration (days)</label>
            <input className="form-input" type="number" min={0} value={form.durationDays} onChange={e => set('durationDays', e.target.value)} placeholder="Estimated duration"/>
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Impact Description</label>
          <textarea className="form-input form-textarea" rows={3} value={form.impactDescription} onChange={e => set('impactDescription', e.target.value)} placeholder="Describe the business impact…"/>
        </div>

        <div style={{ display:'flex', gap:'.75rem', paddingTop:'.5rem' }}>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? <span className="spinner" style={{ width:14, height:14 }}/> : null}
            {loading ? 'Submitting…' : 'Report Blocker'}
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => navigate('/blockers')}>Cancel</button>
        </div>
      </form>
    </div>
  )
}
