import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { requestsApi, categoriesApi, directoryApi } from '../../services/api'
import api from '../../services/api'
import { useToast } from '../../hooks/useToast'
import ToastContainer from '../../components/common/Toast'
import { ChevronLeft } from 'lucide-react'

export default function NewRequestPage() {
  const navigate = useNavigate()
  const { toasts, success, error: showError } = useToast()
  const [depts,     setDepts]     = useState([])
  const [cats,      setCats]      = useState([])
  const [resolvers, setResolvers] = useState([])
  const [loading,   setLoading]   = useState(false)
  const [form, setForm] = useState({
    title: '', description: '', departmentId: '', categoryId: '', priority: 'MEDIUM', assignToId: '',
  })

  useEffect(() => {
    // /departments is an authenticated but non-admin endpoint
    api.get('/departments').then(r => setDepts(r.data)).catch(() => {})
    api.get('/categories').then(r => setCats(r.data)).catch(() => {})
    directoryApi.resolvers().then(r => setResolvers(r.data || [])).catch(() => {})
  }, [])

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.title.trim() || !form.departmentId) {
      showError('Title and Department are required')
      return
    }
    setLoading(true)
    try {
      const payload = {
        title:        form.title,
        description:  form.description,
        departmentId: form.departmentId,
        categoryId:   form.categoryId || null,
        priority:     form.priority,
        assignToId:   form.assignToId || null,
      }
      const res = await requestsApi.create(payload)
      success('Request created: ' + res.data.requestNumber)
      setTimeout(() => navigate('/requests?history=1'), 800)
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to create request')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page-container" style={{ maxWidth: 720 }}>
      <ToastContainer toasts={toasts}/>
      <div style={{ marginBottom: '1.5rem' }}>
        <button className="btn btn-ghost" onClick={() => navigate('/requests')}
                style={{ marginBottom: '.75rem', paddingLeft: 0 }}>
          <ChevronLeft size={16}/> Back to Requests
        </button>
        <h1 className="page-title">New Request</h1>
        <p className="page-subtitle">Describe your issue or request in detail</p>
      </div>

      <form className="card" onSubmit={handleSubmit}
            style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>

        <div className="form-group">
          <label className="form-label">
            Title <span style={{ color: 'var(--color-danger)' }}>*</span>
          </label>
          <input className="form-input"
                 placeholder="Brief summary of your issue"
                 value={form.title}
                 onChange={e => set('title', e.target.value)}
                 required/>
        </div>

        <div className="form-group">
          <label className="form-label">Description</label>
          <textarea className="form-input form-textarea" rows={5}
                    placeholder="Provide full details…"
                    value={form.description}
                    onChange={e => set('description', e.target.value)}/>
        </div>

        <div className="grid-2">
          <div className="form-group">
            <label className="form-label">
              Department <span style={{ color: 'var(--color-danger)' }}>*</span>
            </label>
            <select className="form-input form-select"
                    value={form.departmentId}
                    onChange={e => set('departmentId', e.target.value)}
                    required>
              <option value="">Select department</option>
              {depts.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Category</label>
            <select className="form-input form-select"
                    value={form.categoryId}
                    onChange={e => set('categoryId', e.target.value)}>
              <option value="">Select category (optional)</option>
              {cats.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
        </div>

        <div className="grid-2">
          <div className="form-group">
            <label className="form-label">Priority</label>
            <select className="form-input form-select"
                    value={form.priority}
                    onChange={e => set('priority', e.target.value)}>
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="CRITICAL">Critical</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Send To (Support Agent / Manager)</label>
            <select className="form-input form-select"
                    value={form.assignToId}
                    onChange={e => set('assignToId', e.target.value)}>
              <option value="">Let Admin assign later</option>
              {resolvers.some(u => u.role === 'SUPPORT_AGENT') && (
                <optgroup label="Support Agents">
                  {resolvers.filter(u => u.role === 'SUPPORT_AGENT').map(u => (
                    <option key={u.id} value={u.id}>{u.fullName} — Support Agent</option>
                  ))}
                </optgroup>
              )}
              {resolvers.some(u => u.role === 'MANAGER') && (
                <optgroup label="Managers">
                  {resolvers.filter(u => u.role === 'MANAGER').map(u => (
                    <option key={u.id} value={u.id}>{u.fullName} — Manager</option>
                  ))}
                </optgroup>
              )}
            </select>
            <span style={{ fontSize: '.74rem', color: 'var(--color-text-muted)', marginTop: '.2rem', display: 'block' }}>
              Admin always monitors requests. Route directly to a Support Agent or Manager to resolve it faster.
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '.75rem', paddingTop: '.5rem' }}>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading && <span className="spinner" style={{ width: 14, height: 14 }}/>}
            {loading ? 'Submitting…' : 'Submit Request'}
          </button>
          <button type="button" className="btn btn-secondary"
                  onClick={() => navigate('/requests')}>
            Cancel
          </button>
        </div>
      </form>
    </div>
  )
}
