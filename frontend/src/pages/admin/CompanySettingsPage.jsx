import { useEffect, useState } from 'react'
import { adminApi } from '../../services/api'
import { useToast } from '../../hooks/useToast'
import ToastContainer from '../../components/common/Toast'
import { Settings, Globe, Calendar, Save } from 'lucide-react'

const TIMEZONES = [
  'Asia/Kolkata','Asia/Dubai','Asia/Singapore','Asia/Tokyo','Australia/Sydney',
  'Europe/London','Europe/Berlin','America/New_York','America/Chicago','America/Los_Angeles','UTC',
]
const DATE_FORMATS = ['DD/MM/YYYY','MM/DD/YYYY','YYYY-MM-DD','DD-MM-YYYY']

export default function CompanySettingsPage() {
  const { toasts, success, error: showError } = useToast()
  const [form, setForm] = useState({ timezone:'Asia/Kolkata', dateFormat:'DD/MM/YYYY' })
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    adminApi.company.get()
      .then(r => setForm(f => ({ ...f, timezone: r.data.timezone || 'Asia/Kolkata', dateFormat: r.data.dateFormat || 'DD/MM/YYYY' })))
      .finally(() => setLoading(false))
  }, [])

  const save = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await adminApi.company.update(form)
      success('Company settings saved')
    } catch (err) { showError(err.response?.data?.message || 'Failed to save settings') }
    finally { setSaving(false) }
  }

  if (loading) return <div className="page-container"><div style={{ display:'flex', justifyContent:'center', padding:'3rem' }}><div className="spinner" style={{ width:32, height:32 }}/></div></div>

  return (
    <div className="page-container">
      <ToastContainer toasts={toasts}/>
      <div className="page-header">
        <div>
          <h1 className="page-title">Company Settings</h1>
          <p className="page-subtitle">Regional and display preferences for your organization</p>
        </div>
      </div>

      <form onSubmit={save} style={{ maxWidth:560, display:'flex', flexDirection:'column', gap:'1.25rem' }}>
        <div className="card">
          <h3 style={{ fontWeight:600, marginBottom:'1rem', fontSize:'.95rem', display:'flex', alignItems:'center', gap:'.5rem' }}>
            <Settings size={16}/> Regional Preferences
          </h3>
          <div className="form-group">
            <label className="form-label"><Globe size={13} style={{ display:'inline', marginRight:4 }}/>Time Zone</label>
            <select className="form-input form-select" value={form.timezone} onChange={e => setForm(f => ({ ...f, timezone: e.target.value }))}>
              {TIMEZONES.map(tz => <option key={tz} value={tz}>{tz}</option>)}
            </select>
          </div>
          <div className="form-group" style={{ marginTop:'1rem' }}>
            <label className="form-label"><Calendar size={13} style={{ display:'inline', marginRight:4 }}/>Date Format</label>
            <select className="form-input form-select" value={form.dateFormat} onChange={e => setForm(f => ({ ...f, dateFormat: e.target.value }))}>
              {DATE_FORMATS.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
        </div>
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? <span className="spinner" style={{width:14,height:14}}/> : <Save size={15}/>}
          {saving ? 'Saving…' : 'Save Settings'}
        </button>
      </form>
    </div>
  )
}
