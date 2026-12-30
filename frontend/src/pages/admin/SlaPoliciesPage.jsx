import { useEffect, useState } from 'react'
import { slaApi } from '../../services/slaApi'
import { useToast } from '../../hooks/useToast'
import ToastContainer from '../../components/common/Toast'
import { Save, Clock } from 'lucide-react'

const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']

const DEFAULTS = {
  LOW:      { responseTimeHours: 8,  resolutionTimeHours: 72, workingHoursOnly: true  },
  MEDIUM:   { responseTimeHours: 4,  resolutionTimeHours: 48, workingHoursOnly: true  },
  HIGH:     { responseTimeHours: 2,  resolutionTimeHours: 24, workingHoursOnly: false },
  CRITICAL: { responseTimeHours: 1,  resolutionTimeHours: 4,  workingHoursOnly: false },
}

const PRIORITY_COLORS = {
  LOW: '#10B981', MEDIUM: '#F59E0B', HIGH: '#F97316', CRITICAL: '#EF4444',
}

export default function SlaPoliciesPage() {
  const { toasts, success, error: showError } = useToast()
  const [policies, setPolicies] = useState({})
  const [loading,  setLoading]  = useState(true)
  const [saving,   setSaving]   = useState(null)

  useEffect(() => {
    slaApi.getPolicies()
      .then(r => {
        const map = {}
        r.data.forEach(p => { map[p.priority] = { ...p } })
        // Fill missing priorities with defaults
        PRIORITIES.forEach(p => {
          if (!map[p]) map[p] = { priority: p, ...DEFAULTS[p] }
        })
        setPolicies(map)
      })
      .catch(() => {
        const map = {}
        PRIORITIES.forEach(p => { map[p] = { priority: p, ...DEFAULTS[p] } })
        setPolicies(map)
      })
      .finally(() => setLoading(false))
  }, [])

  const set = (priority, field, value) => {
    setPolicies(prev => ({
      ...prev,
      [priority]: { ...prev[priority], [field]: value },
    }))
  }

  const save = async (priority) => {
    setSaving(priority)
    try {
      const pol = policies[priority]
      await slaApi.upsertPolicy({
        priority,
        responseTimeHours:   parseInt(pol.responseTimeHours),
        resolutionTimeHours: parseInt(pol.resolutionTimeHours),
        workingHoursOnly:    !!pol.workingHoursOnly,
      })
      success(`${priority} SLA policy saved`)
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to save')
    } finally {
      setSaving(null)
    }
  }

  if (loading) return (
    <div style={{ display:'flex', justifyContent:'center', padding:'3rem' }}>
      <div className="spinner" style={{ width:28, height:28 }}/>
    </div>
  )

  return (
    <div className="page-container" style={{ maxWidth: 860 }}>
      <ToastContainer toasts={toasts}/>

      <div className="page-header">
        <div>
          <h1 className="page-title">SLA Policies</h1>
          <p className="page-subtitle">Configure response and resolution times per priority level</p>
        </div>
      </div>

      <div style={{ display:'flex', flexDirection:'column', gap:'1rem' }}>
        {PRIORITIES.map(priority => {
          const pol   = policies[priority] || {}
          const color = PRIORITY_COLORS[priority]
          return (
            <div key={priority} className="card" style={{ borderLeft: `4px solid ${color}` }}>
              <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'1.1rem', flexWrap:'wrap', gap:'.75rem' }}>
                <div style={{ display:'flex', alignItems:'center', gap:'.65rem' }}>
                  <Clock size={18} color={color}/>
                  <span style={{ fontWeight:700, fontSize:'.95rem' }}>{priority}</span>
                </div>
                <button
                  className="btn btn-primary"
                  onClick={() => save(priority)}
                  disabled={saving === priority}
                  style={{ padding:'.4rem .9rem', fontSize:'.82rem' }}
                >
                  {saving === priority
                    ? <span className="spinner" style={{ width:13, height:13 }}/>
                    : <Save size={13}/>}
                  {saving === priority ? 'Saving…' : 'Save'}
                </button>
              </div>

              <div className="grid-3" style={{ gap:'1rem' }}>
                <div className="form-group">
                  <label className="form-label">Response Time (hours)</label>
                  <input
                    className="form-input"
                    type="number" min={1}
                    value={pol.responseTimeHours || ''}
                    onChange={e => set(priority, 'responseTimeHours', e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Resolution Time (hours)</label>
                  <input
                    className="form-input"
                    type="number" min={1}
                    value={pol.resolutionTimeHours || ''}
                    onChange={e => set(priority, 'resolutionTimeHours', e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Working Hours Only</label>
                  <label style={{ display:'flex', alignItems:'center', gap:'.5rem', marginTop:'.55rem', cursor:'pointer' }}>
                    <input
                      type="checkbox"
                      checked={!!pol.workingHoursOnly}
                      onChange={e => set(priority, 'workingHoursOnly', e.target.checked)}
                    />
                    <span style={{ fontSize:'.875rem' }}>Pause outside business hours</span>
                  </label>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
