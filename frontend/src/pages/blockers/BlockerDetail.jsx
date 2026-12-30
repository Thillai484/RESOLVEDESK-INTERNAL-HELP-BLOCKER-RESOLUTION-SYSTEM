import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { blockersApi } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../hooks/useToast'
import ToastContainer from '../../components/common/Toast'
import PriorityBadge from '../../components/common/PriorityBadge'
import { formatDate, formatDateTime } from '../../utils/formatters'
import { ChevronLeft } from 'lucide-react'

const STATUS_OPTIONS = ['ACTIVE','MITIGATED','RESOLVED','ESCALATED']

export default function BlockerDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { isAdmin, isManager, isAgent } = useAuth()
  const { toasts, success, error: showError } = useToast()
  const [blocker, setBlocker] = useState(null)
  const [loading, setLoading] = useState(true)

  const load = () => {
    blockersApi.getById(id)
      .then(r => setBlocker(r.data))
      .catch(() => navigate('/blockers'))
      .finally(() => setLoading(false))
  }

  useEffect(load, [id])

  const handleStatus = async (e) => {
    const status = e.target.value
    if (!status) return
    try {
      await blockersApi.updateStatus(id, status)
      success('Status updated')
      load()
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to update')
    }
  }

  if (loading) return <div style={{ display:'flex', justifyContent:'center', padding:'3rem' }}><div className="spinner" style={{ width:28,height:28 }}/></div>
  if (!blocker) return null

  return (
    <div className="page-container">
      <ToastContainer toasts={toasts}/>
      <button className="btn btn-ghost" onClick={() => navigate('/blockers')} style={{ marginBottom:'1rem', paddingLeft:0 }}>
        <ChevronLeft size={16}/> Back
      </button>

      <div style={{ display:'grid', gridTemplateColumns:'1fr 280px', gap:'1.25rem', alignItems:'start' }}>
        <div style={{ display:'flex', flexDirection:'column', gap:'1.25rem' }}>
          <div className="card">
            <div style={{ display:'flex', gap:'.5rem', marginBottom:'.75rem' }}>
              <PriorityBadge priority={blocker.priority}/>
              <span className={`pill ${blocker.status === 'ACTIVE' ? 'pill-critical' : 'pill-resolved'}`}>{blocker.status}</span>
            </div>
            <h2 style={{ fontWeight:700, fontSize:'1.15rem', marginBottom:'1rem' }}>{blocker.title}</h2>
            {blocker.description && <p style={{ color:'var(--color-text-muted)', lineHeight:1.65, whiteSpace:'pre-wrap', fontSize:'.9rem' }}>{blocker.description}</p>}
          </div>

          {blocker.impactDescription && (
            <div className="card">
              <h3 style={{ fontWeight:600, marginBottom:'.75rem' }}>Impact Description</h3>
              <p style={{ color:'var(--color-text-muted)', lineHeight:1.65, fontSize:'.9rem', whiteSpace:'pre-wrap' }}>{blocker.impactDescription}</p>
            </div>
          )}
        </div>

        <div style={{ display:'flex', flexDirection:'column', gap:'1rem' }}>
          {(isAdmin || isManager || isAgent) && (
            <div className="card">
              <p className="form-label" style={{ marginBottom:'.5rem' }}>Update Status</p>
              <select className="form-input form-select" defaultValue="" onChange={handleStatus}>
                <option value="">Change status…</option>
                {STATUS_OPTIONS.filter(s => s !== blocker.status).map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          )}

          <div className="card">
            <p style={{ fontWeight:600, marginBottom:'.85rem', fontSize:'.9rem' }}>Details</p>
            {[
              { label:'Department',  value: blocker.affectedDepartment?.name || '—' },
              { label:'Affected',    value: `${blocker.affectedEmployeesCount} employees` },
              { label:'Project',     value: blocker.affectedProject || '—' },
              { label:'Start Date',  value: formatDate(blocker.startDate) },
              { label:'Duration',    value: blocker.durationDays ? `${blocker.durationDays} days` : '—' },
              { label:'Reported by', value: blocker.reportedBy?.fullName },
              { label:'Created',     value: formatDateTime(blocker.createdAt) },
            ].map(({ label, value }) => (
              <div key={label} style={{ display:'flex', justifyContent:'space-between', fontSize:'.82rem', marginBottom:'.5rem' }}>
                <span style={{ color:'var(--color-text-muted)' }}>{label}</span>
                <span style={{ fontWeight:500 }}>{value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
