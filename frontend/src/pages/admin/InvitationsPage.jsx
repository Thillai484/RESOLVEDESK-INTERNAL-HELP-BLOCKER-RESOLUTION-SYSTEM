import { useEffect, useState } from 'react'
import { adminApi } from '../../services/api'
import { useToast } from '../../hooks/useToast'
import ToastContainer from '../../components/common/Toast'
import Pagination from '../../components/common/Pagination'
import { Plus, Trash2, Mail, RefreshCw } from 'lucide-react'
import { formatDateTime } from '../../utils/formatters'

const ROLES = ['EMPLOYEE','SUPPORT_AGENT','MANAGER']

export default function InvitationsPage() {
  const { toasts, success, error: showError } = useToast()
  const [invitations, setInvitations] = useState([])
  const [depts,       setDepts]       = useState([])
  const [page,        setPage]        = useState(0)
  const [total,       setTotal]       = useState(0)
  const [loading,     setLoading]     = useState(true)
  const [showModal,   setShowModal]   = useState(false)
  const [form, setForm] = useState({ email:'', fullName:'', phoneNumber:'', role:'EMPLOYEE', departmentId:'' })
  const [submitting, setSubmitting] = useState(false)
  const [inviteLink, setInviteLink] = useState(null)
  const [copied, setCopied] = useState(false)

  const load = (p = 0) => {
    setLoading(true)
    adminApi.invitations.list({ page: p, size: 20 })
      .then(r => { setInvitations(r.data.content); setTotal(r.data.totalElements) })
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
    adminApi.departments.list().then(r => setDepts(r.data)).catch(() => {})
  }, [])

  const handleInvite = async () => {
    if (!form.email.trim() || !form.fullName.trim()) { showError('Email and name are required'); return }
    setSubmitting(true)
    try {
      const res = await adminApi.invitations.invite({ ...form, departmentId: form.departmentId || null })
      if (res.data?.status === 'FAILED') {
        showError(`Invitation saved but email delivery FAILED for ${form.email}. Use Resend or share the link manually.`)
      } else {
        success(`Invitation sent to ${form.email}`)
      }
      setShowModal(false)
      if (res.data?.token) {
        setInviteLink(`${window.location.origin}/invite?token=${res.data.token}`)
      }
      setForm({ email:'', fullName:'', phoneNumber:'', role:'EMPLOYEE', departmentId:'' })
      load()
    } catch (err) { showError(err.response?.data?.message || 'Failed to send invitation') }
    finally { setSubmitting(false) }
  }

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(inviteLink)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch { showError('Could not copy link') }
  }

  const resend = async (id, email) => {
    try {
      const res = await adminApi.invitations.resend(id)
      if (res.data?.status === 'FAILED') {
        showError(`Email delivery FAILED for ${email}. Check SMTP configuration or share the link manually.`)
      } else {
        success(`Invitation resent to ${email}`)
      }
      if (res.data?.token) {
        setInviteLink(`${window.location.origin}/invite?token=${res.data.token}`)
      }
      load()
    } catch (err) { showError(err.response?.data?.message || 'Failed to resend invitation') }
  }

  const revoke = async (id) => {
    try {
      await adminApi.invitations.revoke(id)
      success('Invitation revoked')
      load()
    } catch { showError('Failed to revoke') }
  }

  const STATUS_COLORS = { PENDING:'pill-new', SENT:'pill-new', ACCEPTED:'pill-resolved', EXPIRED:'pill-cancelled', REVOKED:'pill-cancelled', FAILED:'pill-cancelled' }

  return (
    <div className="page-container">
      <ToastContainer toasts={toasts}/>
      <div className="page-header">
        <div>
          <h1 className="page-title">Invitations</h1>
          <p className="page-subtitle">Manage employee invitations</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          <Plus size={16}/> Invite Employee
        </button>
      </div>

      {/* Invite Modal */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 style={{ fontWeight:600 }}>Invite Employee</h3>
              <button className="btn btn-ghost" style={{ padding:'.25rem' }} onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body" style={{ display:'flex', flexDirection:'column', gap:'1rem' }}>
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input className="form-input" placeholder="Employee full name" value={form.fullName} onChange={e => setForm(f => ({ ...f, fullName: e.target.value }))}/>
              </div>
              <div className="form-group">
                <label className="form-label">Email Address</label>
                <input className="form-input" type="email" placeholder="employee@company.com" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))}/>
              </div>
              <div className="form-group">
                <label className="form-label">Phone Number (optional)</label>
                <input className="form-input" type="tel" placeholder="+1 555 000 0000" value={form.phoneNumber} onChange={e => setForm(f => ({ ...f, phoneNumber: e.target.value }))}/>
              </div>
              <div className="form-group">
                <label className="form-label">Role</label>
                <select className="form-input form-select" value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))}>
                  {ROLES.map(r => <option key={r} value={r}>{r.replace('_',' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Department (optional)</label>
                <select className="form-input form-select" value={form.departmentId} onChange={e => setForm(f => ({ ...f, departmentId: e.target.value }))}>
                  <option value="">No specific department</option>
                  {depts.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleInvite} disabled={submitting}>
                {submitting ? <span className="spinner" style={{ width:14, height:14 }}/> : <Mail size={15}/>}
                {submitting ? 'Sending…' : 'Send Invitation'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Invite link modal */}
      {inviteLink && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 style={{ fontWeight:600 }}>Invitation Created</h3>
              <button className="btn btn-ghost" style={{ padding:'.25rem' }} onClick={() => setInviteLink(null)}>✕</button>
            </div>
            <div className="modal-body">
              <p style={{ fontSize:'.85rem', color:'var(--color-text-muted)', marginBottom:'1rem' }}>
                Share this link with the invitee. They must sign in with Google using the invited email address.
              </p>
              <div style={{ display:'flex', gap:'.5rem' }}>
                <input className="form-input" readOnly value={inviteLink} onFocus={e => e.target.select()} style={{ fontSize:'.78rem' }}/>
                <button className="btn btn-primary" onClick={copyLink} style={{ whiteSpace:'nowrap' }}>
                  {copied ? 'Copied!' : 'Copy'}
                </button>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setInviteLink(null)}>Done</button>
            </div>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="card" style={{ padding:0, overflow:'hidden' }}>
        {loading ? (
          <div style={{ padding:'3rem', display:'flex', justifyContent:'center' }}><div className="spinner" style={{ width:28, height:28 }}/></div>
        ) : invitations.length === 0 ? (
          <div className="empty-state"><Mail size={48}/><p>No invitations yet</p></div>
        ) : (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Department</th><th>Status</th><th>Expires</th><th></th></tr></thead>
                <tbody>
                  {invitations.map(i => (
                    <tr key={i.id}>
                      <td style={{ fontWeight:500 }}>{i.fullName}</td>
                      <td style={{ fontSize:'.85rem', color:'var(--color-text-muted)' }}>{i.email}</td>
                      <td><span className="pill pill-new">{i.role?.replace('_',' ')}</span></td>
                      <td style={{ fontSize:'.85rem' }}>{i.department?.name || '—'}</td>
                      <td><span className={`pill ${STATUS_COLORS[i.status] || ''}`}>{i.status}</span></td>
                      <td style={{ fontSize:'.8rem', color:'var(--color-text-muted)' }}>{formatDateTime(i.expiresAt)}</td>
                      <td>
                        <div style={{ display:'flex', gap:'.35rem', alignItems:'center' }}>
                          {i.status !== 'ACCEPTED' && (
                            <button className="btn btn-ghost" style={{ padding:'.3rem .5rem' }} title="Resend invitation"
                                    onClick={() => resend(i.id, i.email)}>
                              <RefreshCw size={14}/>
                            </button>
                          )}
                          {(i.status === 'PENDING' || i.status === 'SENT' || i.status === 'FAILED') && (
                            <button className="btn btn-ghost" style={{ padding:'.3rem .5rem', color:'var(--color-danger)' }} title="Revoke"
                                    onClick={() => revoke(i.id)}>
                              <Trash2 size={14}/>
                            </button>
                          )}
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
