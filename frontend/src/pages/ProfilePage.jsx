import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { authApi } from '../services/api'
import { useToast } from '../hooks/useToast'
import ToastContainer from '../components/common/Toast'
import { formatDateTime } from '../utils/formatters'
import { Mail, Phone, User, Shield, Building2, Calendar, Pencil, X, Check } from 'lucide-react'

export default function ProfilePage() {
  const { profile, refreshProfile } = useAuth()
  const { toasts, success, error: showError } = useToast()
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({ fullName: '', phoneNumber: '' })
  const [saving, setSaving] = useState(false)

  if (!profile) return null

  const startEdit = () => {
    setForm({ fullName: profile.fullName || '', phoneNumber: profile.phoneNumber || '' })
    setEditing(true)
  }

  const save = async () => {
    if (!form.fullName.trim()) { showError('Name is required'); return }
    setSaving(true)
    try {
      await authApi.updateProfile({ fullName: form.fullName.trim(), phoneNumber: form.phoneNumber.trim() || null })
      await refreshProfile()
      setEditing(false)
      success('Profile updated')
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to update profile')
    } finally { setSaving(false) }
  }

  return (
    <div className="page-container" style={{ maxWidth:600 }}>
      <ToastContainer toasts={toasts}/>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'1.5rem' }}>
        <h1 className="page-title" style={{ marginBottom:0 }}>My Profile</h1>
        {!editing && (
          <button className="btn btn-secondary" onClick={startEdit}>
            <Pencil size={14}/> Edit
          </button>
        )}
      </div>

      <div className="card">
        <div style={{ display:'flex', alignItems:'center', gap:'1.25rem', marginBottom:'1.5rem', paddingBottom:'1.5rem', borderBottom:'1px solid var(--color-border)' }}>
          {profile.avatarUrl ? (
            <img src={profile.avatarUrl} alt="" style={{ width:72, height:72, borderRadius:'50%', objectFit:'cover' }}/>
          ) : (
            <div style={{ width:72, height:72, borderRadius:'50%', background:'var(--color-primary)', color:'#fff', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'1.6rem', fontWeight:700 }}>
              {profile.fullName?.[0]}
            </div>
          )}
          <div>
            <h2 style={{ fontWeight:700, fontSize:'1.2rem' }}>{profile.fullName}</h2>
            <span style={{ background:'var(--color-primary-light)', color:'var(--color-primary)', padding:'2px 10px', borderRadius:999, fontSize:'.78rem', fontWeight:600 }}>
              {profile.role?.replace('_', ' ')}
            </span>
          </div>
        </div>

        {editing ? (
          <div style={{ display:'flex', flexDirection:'column', gap:'1rem' }}>
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input className="form-input" value={form.fullName} onChange={e => setForm(f => ({ ...f, fullName: e.target.value }))}/>
            </div>
            <div className="form-group">
              <label className="form-label">Phone Number</label>
              <input className="form-input" value={form.phoneNumber} onChange={e => setForm(f => ({ ...f, phoneNumber: e.target.value }))} placeholder="Optional"/>
            </div>
            <div style={{ display:'flex', gap:'.75rem', justifyContent:'flex-end' }}>
              <button className="btn btn-ghost" onClick={() => setEditing(false)} disabled={saving}>
                <X size={14}/> Cancel
              </button>
              <button className="btn btn-primary" onClick={save} disabled={saving}>
                {saving ? <span className="spinner" style={{ width:14, height:14 }}/> : <Check size={14}/>}
                {saving ? 'Saving…' : 'Save'}
              </button>
            </div>
          </div>
        ) : (
          <>
            {[
              { icon: Mail,     label:'Email',       value: profile.email },
              { icon: Phone,    label:'Phone',       value: profile.phoneNumber },
              { icon: Building2,label:'Company',     value: profile.companyName },
              { icon: Shield,   label:'Role',        value: profile.role?.replace('_',' ') },
            ].map(({ icon: Icon, label, value }) => (
              <div key={label} style={{ display:'flex', alignItems:'center', gap:'.85rem', padding:'.65rem 0', borderBottom:'1px solid var(--color-border)' }}>
                <Icon size={17} style={{ color:'var(--color-text-muted)', flexShrink:0 }}/>
                <div>
                  <div style={{ fontSize:'.72rem', color:'var(--color-text-muted)', fontWeight:500 }}>{label}</div>
                  <div style={{ fontSize:'.9rem', fontWeight:500 }}>{value || '—'}</div>
                </div>
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  )
}
