import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { blockersApi } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../hooks/useToast'
import ToastContainer from '../../components/common/Toast'
import PriorityBadge from '../../components/common/PriorityBadge'
import FileUpload from '../../components/common/FileUpload'
import AttachmentList from '../../components/common/AttachmentList'
import VoiceRecorder from '../../components/common/VoiceRecorder'
import VoiceRecordingList from '../../components/common/VoiceRecordingList'
import ResolutionModal from '../../components/common/ResolutionModal'
import { formatDate, formatDateTime } from '../../utils/formatters'
import { ChevronLeft, Image as ImageIcon, Mic, ChevronDown, FileCheck2 } from 'lucide-react'

const STATUS_OPTIONS = ['ACTIVE','MITIGATED','RESOLVED','ESCALATED']
const STATUS_COLORS  = { ACTIVE:'pill-critical', ESCALATED:'pill-high', MITIGATED:'pill-medium', RESOLVED:'pill-resolved' }

export default function BlockerDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { profile, isAdmin, isManager, isAgent } = useAuth()
  const { toasts, success, error: showError } = useToast()
  const [blocker, setBlocker] = useState(null)
  const [loading, setLoading] = useState(true)
  const [showEvidence, setShowEvidence] = useState(true)
  const [showVoice, setShowVoice] = useState(true)
  const [mediaVersion, setMediaVersion] = useState(0)
  const [hasResolutionPdf, setHasResolutionPdf] = useState(false)
  const [pendingResolve, setPendingResolve] = useState(false)

  const load = () => {
    blockersApi.getById(id)
      .then(r => setBlocker(r.data))
      .catch(() => navigate('/blockers'))
      .finally(() => setLoading(false))
  }

  useEffect(load, [id])

  const handleMediaUpdated = () => {
    setMediaVersion(v => v + 1)
  }

  const handleStatus = async (e) => {
    const status = e.target.value
    if (!status) return
    // Require Resolution Report PDF before resolving a blocker
    if (status === 'RESOLVED' && !hasResolutionPdf) {
      setPendingResolve(true)
      return
    }
    try {
      await blockersApi.updateStatus(id, status)
      success('Status updated')
      load()
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to update'
      if (msg.toLowerCase().includes('resolution report pdf')) {
        setPendingResolve(true)
        return
      }
      showError(msg)
    }
  }

  const handleResolutionConfirm = async (_comment, resolutionAmount) => {
    await blockersApi.updateStatus(id, 'RESOLVED', resolutionAmount)
    setPendingResolve(false)
    setMediaVersion(v => v + 1)
    load()
    success('Resolution report uploaded & blocker marked RESOLVED')
  }

  if (loading) return <div style={{ display:'flex', justifyContent:'center', padding:'3rem' }}><div className="spinner" style={{ width:28, height:28 }}/></div>
  if (!blocker) return null

  // Admin has view-only access to blocker evidence and voice recordings
  const canAddMedia = isManager || isAgent || blocker.reportedBy?.id === profile?.id

  return (
    <div className="page-container">
      <ToastContainer toasts={toasts}/>
      {pendingResolve && (
        <ResolutionModal
          entityType="blocker"
          entityId={id}
          targetStatus="RESOLVED"
          titleLabel={blocker.title}
          onClose={() => setPendingResolve(false)}
          onConfirm={handleResolutionConfirm}
        />
      )}
      <button className="btn btn-ghost" onClick={() => navigate('/blockers')} style={{ marginBottom:'1rem', paddingLeft:0 }}>
        <ChevronLeft size={16}/> Back
      </button>

      <div style={{ display:'grid', gridTemplateColumns:'minmax(0, 1fr) 320px', gap:'1.25rem', alignItems:'start' }}>
        <div style={{ display:'flex', flexDirection:'column', gap:'1.25rem' }}>
          <div className="card">
            <div style={{ display:'flex', gap:'.5rem', marginBottom:'.75rem', flexWrap:'wrap' }}>
              <PriorityBadge priority={blocker.priority}/>
              <span className={`pill ${STATUS_COLORS[blocker.status] || 'pill-medium'}`}>{blocker.status === 'RESOLVED' ? 'Completed' : blocker.status}</span>
            </div>
            <h2 style={{ fontWeight:700, fontSize:'1.2rem', marginBottom:'1rem' }}>{blocker.title}</h2>
            {blocker.description && (
              <p style={{ color:'var(--color-text-muted)', lineHeight:1.65, whiteSpace:'pre-wrap', fontSize:'.92rem' }}>
                {blocker.description}
              </p>
            )}
          </div>

          {blocker.impactDescription && (
            <div className="card">
              <h3 style={{ fontWeight:600, marginBottom:'.75rem', fontSize:'.96rem' }}>Impact Description</h3>
              <p style={{ color:'var(--color-text-muted)', lineHeight:1.65, fontSize:'.9rem', whiteSpace:'pre-wrap' }}>
                {blocker.impactDescription}
              </p>
            </div>
          )}

          {/* Resolution Report PDF highlight card */}
          {(hasResolutionPdf || blocker.resolutionAmount != null) && (
            <div className="card" style={{ border: '1px solid rgba(197,160,89,0.55)' }}>
              <h3 style={{ fontWeight: 700, fontSize: '.96rem', display: 'flex', alignItems: 'center', gap: '.45rem', marginBottom: '.75rem' }}>
                <FileCheck2 size={17} style={{ color: 'var(--color-gold)' }}/> Resolution Report (PDF)
              </h3>
              {blocker.resolutionAmount != null && (
                <div style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  padding: '.6rem .85rem', marginBottom: '.75rem', borderRadius: 'var(--radius-sm)',
                  background: 'var(--color-gold-soft)', border: '1px solid rgba(197,160,89,0.4)',
                  fontSize: '.86rem',
                }}>
                  <span style={{ color: 'var(--color-text-muted)', fontWeight: 600 }}>Resolution Cost</span>
                  <span style={{ color: 'var(--color-text)', fontWeight: 800 }}>
                    ₹{Number(blocker.resolutionAmount).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
              )}
              <AttachmentList blockerId={id} refreshKey={mediaVersion} purposeFilter="RESOLUTION" emptyText="No resolution report uploaded yet"/>
            </div>
          )}

          {/* Proof / Evidence card (expanded by default so Staff & Reporter see immediately) */}
          <div className="card" style={{ padding:0, overflow:'hidden' }}>
            <button
              onClick={() => setShowEvidence(s => !s)}
              style={{
                width:'100%', display:'flex', alignItems:'center', justifyContent:'space-between',
                padding:'1rem 1.25rem', background:'none', border:'none', cursor:'pointer',
                fontWeight:700, fontSize:'.95rem', color:'var(--color-text)',
              }}
            >
              <span style={{ display:'flex', alignItems:'center', gap:'.5rem' }}>
                <ImageIcon size={16} style={{ color:'var(--color-gold)' }}/> Proof &amp; Evidence (Images / PDFs)
              </span>
              <ChevronDown size={16} style={{
                color:'var(--color-text-muted)',
                transform: showEvidence ? 'rotate(180deg)' : 'none',
                transition:'transform .2s ease',
              }}/>
            </button>
            {showEvidence && (
              <div style={{ padding:'0 1.25rem 1.25rem', display:'flex', flexDirection:'column', gap:'1rem' }}>
                <AttachmentList
                  blockerId={id}
                  refreshKey={mediaVersion}
                  emptyText="No proof or evidence attached yet"
                  onLoaded={list => setHasResolutionPdf(list.some(a => a.purpose === 'RESOLUTION'))}
                />
                {canAddMedia && <FileUpload blockerId={id} onUploaded={handleMediaUpdated}/>}
              </div>
            )}
          </div>

          {/* Voice Messages card (expanded by default so Staff & Reporter see immediately) */}
          <div className="card" style={{ padding:0, overflow:'hidden' }}>
            <button
              onClick={() => setShowVoice(s => !s)}
              style={{
                width:'100%', display:'flex', alignItems:'center', justifyContent:'space-between',
                padding:'1rem 1.25rem', background:'none', border:'none', cursor:'pointer',
                fontWeight:700, fontSize:'.95rem', color:'var(--color-text)',
              }}
            >
              <span style={{ display:'flex', alignItems:'center', gap:'.5rem' }}>
                <Mic size={16} style={{ color:'var(--color-gold)' }}/> Voice Messages
              </span>
              <ChevronDown size={16} style={{
                color:'var(--color-text-muted)',
                transform: showVoice ? 'rotate(180deg)' : 'none',
                transition:'transform .2s ease',
              }}/>
            </button>
            {showVoice && (
              <div style={{ padding:'0 1.25rem 1.25rem', display:'flex', flexDirection:'column', gap:'1rem' }}>
                <VoiceRecordingList blockerId={id} refreshKey={mediaVersion}/>
                {canAddMedia && <VoiceRecorder blockerId={id} onSaved={handleMediaUpdated}/>}
              </div>
            )}
          </div>
        </div>

        {/* Right sidebar */}
        <div style={{ display:'flex', flexDirection:'column', gap:'1rem' }}>
          {(isManager || isAgent) && (
            <div className="card" style={{ display:'flex', flexDirection:'column', gap:'.7rem' }}>
              <p className="form-label" style={{ marginBottom:0 }}>Update Status</p>
              <select className="form-input form-select" value="" onChange={handleStatus}>
                <option value="">Change status…</option>
                {STATUS_OPTIONS.filter(s => s !== blocker.status).map(s => (
                  <option key={s} value={s}>
                    {s === 'RESOLVED' ? 'Completed (requires Proof PDF)' : s}
                  </option>
                ))}
              </select>
              {blocker.status !== 'RESOLVED' && (
                <button
                  type="button"
                  className="btn btn-primary w-full"
                  onClick={() => setPendingResolve(true)}
                >
                  <FileCheck2 size={15}/> Mark Completed (Upload Proof PDF)
                </button>
              )}
              <p style={{ fontSize:'.74rem', color:'var(--color-text-muted)', margin:0, lineHeight:1.45 }}>
                Proof PDF (plus optional amount) is required before marking this blocker completed.
              </p>
            </div>
          )}

          <div className="card">
            <p style={{ fontWeight:700, marginBottom:'.85rem', fontSize:'.9rem' }}>Blocker Details</p>
            {[
              { label:'Department',  value: blocker.affectedDepartment?.name || '—' },
              { label:'Affected',    value: `${blocker.affectedEmployeesCount} employees` },
              { label:'Project',     value: blocker.affectedProject || '—' },
              { label:'Start Date',  value: formatDate(blocker.startDate) },
              { label:'Duration',    value: blocker.durationDays ? `${blocker.durationDays} days` : '—' },
              { label:'Reported by', value: blocker.reportedBy?.fullName },
              ...(blocker.responsibleOwner ? [{
                label:'Sent To',
                value: `${blocker.responsibleOwner.fullName} (${blocker.responsibleOwner.role === 'SUPPORT_AGENT' ? 'Support Agent' : blocker.responsibleOwner.role})`,
              }] : []),
              ...(blocker.resolutionAmount != null ? [{
                label:'Resolution Cost',
                value: `₹${Number(blocker.resolutionAmount).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
              }] : []),
              { label:'Created',     value: formatDateTime(blocker.createdAt) },
            ].map(({ label, value }) => (
              <div key={label} style={{ display:'flex', justifyContent:'space-between', fontSize:'.82rem', marginBottom:'.55rem', gap:'.5rem' }}>
                <span style={{ color:'var(--color-text-muted)' }}>{label}</span>
                <span style={{ fontWeight:600, textAlign:'right' }}>{value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
