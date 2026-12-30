import { useEffect, useRef, useState } from 'react'
import { adminApi } from '../../services/api'
import { uploadToStorage } from '../../services/fileApi'
import { useToast } from '../../hooks/useToast'
import ToastContainer from '../../components/common/Toast'
import { Building2, Mail, Phone, MapPin, Globe, Camera, Save } from 'lucide-react'

export default function CompanyProfilePage() {
  const { toasts, success, error: showError } = useToast()
  const [company, setCompany] = useState(null)
  const [form, setForm] = useState({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploadingLogo, setUploadingLogo] = useState(false)
  const fileRef = useRef(null)

  const load = () => {
    setLoading(true)
    adminApi.company.get()
      .then(r => { setCompany(r.data); setForm({
        name: r.data.name, domain: r.data.domain || '',
        contactEmail: r.data.contactEmail || '', phone: r.data.phone || '',
        address: r.data.address || '', timezone: r.data.timezone || 'Asia/Kolkata',
        dateFormat: r.data.dateFormat || 'DD/MM/YYYY',
      })})
      .finally(() => setLoading(false))
  }
  useEffect(load, [])

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }))

  const handleLogo = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadingLogo(true)
    try {
      const { downloadUrl } = await uploadToStorage(
        file, `companies/${company.id}/logo`)
      const r = await adminApi.company.update({ logoUrl: downloadUrl })
      setCompany(r.data)
      success('Company logo updated')
    } catch (err) { showError('Logo upload failed') }
    finally { setUploadingLogo(false); e.target.value = '' }
  }

  const save = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const r = await adminApi.company.update(form)
      setCompany(r.data)
      success('Company profile updated')
    } catch (err) { showError(err.response?.data?.message || 'Failed to update company') }
    finally { setSaving(false) }
  }

  if (loading) return <div className="page-container"><div style={{ display:'flex', justifyContent:'center', padding:'3rem' }}><div className="spinner" style={{ width:32, height:32 }}/></div></div>

  return (
    <div className="page-container">
      <ToastContainer toasts={toasts}/>
      <div className="page-header">
        <div>
          <h1 className="page-title">Company Profile</h1>
          <p className="page-subtitle">Manage your organization's information</p>
        </div>
      </div>

      <form onSubmit={save} style={{ display:'flex', flexDirection:'column', gap:'1.25rem', maxWidth:760 }}>
        {/* Logo + identity */}
        <div className="card" style={{ display:'flex', gap:'1.5rem', alignItems:'center' }}>
          <div style={{ position:'relative', flexShrink:0 }}>
            {company?.logoUrl ? (
              <img src={company.logoUrl} alt="logo" style={{ width:88, height:88, borderRadius:16, objectFit:'cover', border:'1px solid var(--color-border)' }}/>
            ) : (
              <div style={{ width:88, height:88, borderRadius:16, background:'var(--color-primary)', color:'#fff', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'2rem', fontWeight:800 }}>
                {company?.name?.[0] || 'R'}
              </div>
            )}
            <button type="button" onClick={() => fileRef.current?.click()}
              style={{ position:'absolute', bottom:-4, right:-4, width:30, height:30, borderRadius:'50%', background:'var(--color-primary)', color:'#fff', border:'2px solid #fff', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center' }}
              title="Change logo">
              {uploadingLogo ? <span className="spinner" style={{width:12,height:12}}/> : <Camera size={13}/>}
            </button>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={handleLogo}/>
          </div>
          <div>
            <div style={{ fontWeight:700, fontSize:'1.15rem' }}>{company?.name}</div>
            <div style={{ fontSize:'.82rem', color:'var(--color-text-muted)', marginTop:'.2rem' }}>
              Company ID: {company?.id?.slice(0,8)}… · Member since {company?.createdAt ? new Date(company.createdAt).toLocaleDateString() : '—'}
            </div>
          </div>
        </div>

        <div className="card">
          <h3 style={{ fontWeight:600, marginBottom:'1rem', fontSize:'.95rem' }}>Organization Details</h3>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'1rem' }}>
            <div className="form-group">
              <label className="form-label"><Building2 size={13} style={{ display:'inline', marginRight:4 }}/>Company Name</label>
              <input className="form-input" value={form.name || ''} onChange={set('name')} required/>
            </div>
            <div className="form-group">
              <label className="form-label"><Globe size={13} style={{ display:'inline', marginRight:4 }}/>Domain</label>
              <input className="form-input" placeholder="company.com" value={form.domain || ''} onChange={set('domain')}/>
            </div>
            <div className="form-group">
              <label className="form-label"><Mail size={13} style={{ display:'inline', marginRight:4 }}/>Contact Email</label>
              <input className="form-input" type="email" placeholder="info@company.com" value={form.contactEmail || ''} onChange={set('contactEmail')}/>
            </div>
            <div className="form-group">
              <label className="form-label"><Phone size={13} style={{ display:'inline', marginRight:4 }}/>Phone</label>
              <input className="form-input" type="tel" placeholder="+1 555 000 0000" value={form.phone || ''} onChange={set('phone')}/>
            </div>
            <div className="form-group" style={{ gridColumn:'1/-1' }}>
              <label className="form-label"><MapPin size={13} style={{ display:'inline', marginRight:4 }}/>Address</label>
              <input className="form-input" placeholder="Street, City, Country" value={form.address || ''} onChange={set('address')}/>
            </div>
          </div>
        </div>

        <div className="modal-footer" style={{ padding:0 }}>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? <span className="spinner" style={{width:14,height:14}}/> : <Save size={15}/>}
            {saving ? 'Saving…' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  )
}
