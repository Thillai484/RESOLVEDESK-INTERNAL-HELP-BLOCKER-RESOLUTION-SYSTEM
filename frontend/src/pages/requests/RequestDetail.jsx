import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { requestsApi, directoryApi } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../hooks/useToast'
import ToastContainer from '../../components/common/Toast'
import StatusBadge from '../../components/common/StatusBadge'
import PriorityBadge from '../../components/common/PriorityBadge'
import { formatDateTime, timeAgo } from '../../utils/formatters'
import { ChevronLeft, Send, Lock, User, Clock, ArrowRight, Paperclip, Mic, ChevronDown, FileCheck2 } from 'lucide-react'
import SlaIndicator from '../../components/common/SlaIndicator'
import FileUpload from '../../components/common/FileUpload'
import AttachmentList from '../../components/common/AttachmentList'
import VoiceRecorder from '../../components/common/VoiceRecorder'
import VoiceRecordingList from '../../components/common/VoiceRecordingList'
import ResolutionModal from '../../components/common/ResolutionModal'

const ROLE_LABEL = { ADMIN:'Admin', MANAGER:'Manager', SUPPORT_AGENT:'Support Agent', EMPLOYEE:'Employee' }

const VALID_NEXT = {
  NEW: ['ASSIGNED','CANCELLED'],
  ASSIGNED: ['IN_PROGRESS','CANCELLED'],
  IN_PROGRESS: ['WAITING_FOR_EMPLOYEE','RESOLVED'],
  WAITING_FOR_EMPLOYEE: ['IN_PROGRESS','RESOLVED'],
  RESOLVED: ['CLOSED','REOPENED'],
  REOPENED: ['ASSIGNED','IN_PROGRESS'],
  CLOSED: ['REOPENED'],
  CANCELLED: [],
}

export default function RequestDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { profile, isAgent, isAdmin, isManager, isEmployee } = useAuth()
  const { toasts, success, error: showError } = useToast()

  const [request,  setRequest]  = useState(null)
  const [comments, setComments] = useState([])
  const [timeline, setTimeline] = useState([])
  const [agents,   setAgents]   = useState([])
  const [loading,  setLoading]  = useState(true)
  const [comment,  setComment]  = useState('')
  const [isInternal, setIsInternal] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [tab,       setTab]      = useState('comments')
  const [showAttachments, setShowAttachments] = useState(true)
  const [showVoice, setShowVoice] = useState(true)
  const [mediaVersion, setMediaVersion] = useState(0)
  const [hasResolutionPdf, setHasResolutionPdf] = useState(false)
  const [pendingResolutionStatus, setPendingResolutionStatus] = useState(null)

  const handleMediaUpdated = () => {
    setMediaVersion(v => v + 1)
    load()
  }

  const load = async () => {
    try {
      const [rRes, cRes, tRes] = await Promise.all([
        requestsApi.getById(id),
        requestsApi.getComments(id),
        requestsApi.getTimeline(id),
      ])
      setRequest(rRes.data)
      setComments(cRes.data)
      setTimeline(tRes.data)
    } catch { navigate('/requests') }
    finally { setLoading(false) }
  }

  useEffect(() => {
    load()
    if (isAdmin) {
      directoryApi.assignable()
        .then(r => setAgents(r.data || []))
        .catch(() => {})
    }
  }, [id])

  const handleComment = async (e) => {
    e.preventDefault()
    if (!comment.trim()) return
    setSubmitting(true)
    try {
      await requestsApi.addComment(id, { content: comment, isInternal, parentCommentId: null })
      setComment(''); setIsInternal(false)
      await load()
      success('Comment added')
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to add comment')
    } finally { setSubmitting(false) }
  }

  const handleStatusChange = async (e) => {
    const status = e.target.value
    if (!status) return
    // Require Resolution Report PDF before completing a request
    if ((status === 'RESOLVED' || status === 'CLOSED') && !hasResolutionPdf) {
      setPendingResolutionStatus(status)
      return
    }
    try {
      await requestsApi.updateStatus(id, { status, comment: `Status changed to ${status}` })
      await load()
      success('Status updated')
    } catch (err) {
      const msg = err.response?.data?.message || 'Invalid transition'
      if (msg.toLowerCase().includes('resolution report pdf')) {
        setPendingResolutionStatus(status)
        return
      }
      showError(msg)
    }
  }

  const handleResolutionConfirm = async (resolutionComment, resolutionAmount) => {
    const target = pendingResolutionStatus || 'RESOLVED'
    await requestsApi.updateStatus(id, {
      status: target,
      comment: resolutionComment,
      ...(resolutionAmount != null ? { resolutionAmount } : {}),
    })
    setPendingResolutionStatus(null)
    setMediaVersion(v => v + 1)
    await load()
    success(`Resolution report uploaded & request marked ${target.replace(/_/g, ' ')}`)
  }

  const handleAssign = async (e) => {
    const agentId = e.target.value
    if (!agentId) return
    try {
      await requestsApi.assign(id, { agentId, notes: '' })
      await load()
      success('Request assigned')
    } catch (err) {
      showError(err.response?.data?.message || 'Assignment failed')
    }
  }

  const handleReopen = async () => {
    try {
      await requestsApi.updateStatus(id, { status: 'REOPENED', comment: 'Reopened by requester' })
      await load()
      success('Request reopened')
    } catch (err) {
      showError(err.response?.data?.message || 'Could not reopen request')
    }
  }

  if (loading) return <div style={{ display:'flex', justifyContent:'center', padding:'3rem' }}><div className="spinner" style={{ width:32, height:32 }}/></div>
  if (!request) return null

  const nextStatuses = VALID_NEXT[request.status] || []
  // Only assigned Support Agent or Manager can change request status; Admin only assigns.
  const canChangeStatus = isManager || (isAgent && request.assignedTo?.id === profile?.id)

  return (
    <div className="page-container">
      <ToastContainer toasts={toasts}/>
      {pendingResolutionStatus && (
        <ResolutionModal
          entityType="request"
          entityId={id}
          targetStatus={pendingResolutionStatus}
          titleLabel={request.requestNumber}
          onClose={() => setPendingResolutionStatus(null)}
          onConfirm={handleResolutionConfirm}
        />
      )}
      <button className="btn btn-ghost" onClick={() => navigate('/requests')} style={{ marginBottom:'1rem', paddingLeft:0 }}>
        <ChevronLeft size={16}/> Back
      </button>

      <div style={{ display:'grid', gridTemplateColumns:'1fr 300px', gap:'1.25rem', alignItems:'start' }}>
        {/* Main */}
        <div style={{ display:'flex', flexDirection:'column', gap:'1.25rem' }}>
          <div className="card">
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', flexWrap:'wrap', gap:'.75rem', marginBottom:'1rem' }}>
              <span style={{ fontFamily:'monospace', color:'var(--color-primary)', fontWeight:600 }}>{request.requestNumber}</span>
              <div style={{ display:'flex', gap:'.5rem' }}>
                <PriorityBadge priority={request.priority}/>
                <StatusBadge status={request.status}/>
              </div>
            </div>
            <h2 style={{ fontWeight:700, fontSize:'1.15rem', marginBottom:'.75rem' }}>{request.title}</h2>
            {request.description && (
              <p style={{ color:'var(--color-text-muted)', lineHeight:1.65, fontSize:'.9rem', whiteSpace:'pre-wrap' }}>{request.description}</p>
            )}
          </div>

          {/* Tabs */}
          <div className="card" style={{ padding:0, overflow:'hidden' }}>
            <div style={{ display:'flex', borderBottom:'1px solid var(--color-border)' }}>
              {['comments','timeline'].map(t => (
                <button key={t} onClick={() => setTab(t)}
                  style={{ padding:'.75rem 1.25rem', background:'none', border:'none', fontWeight:tab===t?600:400,
                    color:tab===t?'var(--color-primary)':'var(--color-text-muted)',
                    borderBottom:tab===t?'2px solid var(--color-primary)':'2px solid transparent',
                    cursor:'pointer', fontSize:'.875rem', textTransform:'capitalize' }}>
                  {t}
                </button>
              ))}
            </div>

            <div style={{ padding:'1.25rem' }}>
              {tab === 'comments' && (
                <>
                  {comments.length === 0 && <p style={{ color:'var(--color-text-muted)', textAlign:'center', padding:'1rem 0' }}>No comments yet</p>}
                  {comments.map(c => (
                    <div key={c.id} style={{ marginBottom:'1rem', padding:'1rem', background:'var(--color-surface-2)', borderRadius:'var(--radius-sm)', border: c.isInternal ? '1px solid var(--color-warning)' : 'none' }}>
                      <div style={{ display:'flex', alignItems:'center', gap:'.5rem', marginBottom:'.5rem', flexWrap:'wrap' }}>
                        <div style={{ width:28, height:28, borderRadius:'50%', background:'var(--color-primary)', color:'#fff', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'.8rem', fontWeight:700 }}>
                          {c.author?.fullName?.[0] || 'U'}
                        </div>
                        <span style={{ fontWeight:600, fontSize:'.875rem' }}>{c.author?.fullName}</span>
                        {c.author?.role && (
                          <span style={{ background:'var(--color-surface)', color:'var(--color-text-muted)', border:'1px solid var(--color-border)', padding:'1px 7px', borderRadius:999, fontSize:'.68rem', fontWeight:600 }}>
                            {ROLE_LABEL[c.author.role] || c.author.role}
                          </span>
                        )}
                        {c.isInternal && <span style={{ background:'#FEF3C7', color:'#92400E', padding:'1px 7px', borderRadius:999, fontSize:'.7rem', fontWeight:600 }}>Internal Note</span>}
                        <span style={{ color:'var(--color-text-light)', fontSize:'.78rem', marginLeft:'auto' }}>{timeAgo(c.createdAt)}</span>
                      </div>
                      <p style={{ fontSize:'.875rem', lineHeight:1.6, whiteSpace:'pre-wrap' }}>{c.content}</p>
                    </div>
                  ))}

                  <form onSubmit={handleComment} style={{ marginTop:'1rem' }}>
                    <textarea className="form-input form-textarea" value={comment} onChange={e => setComment(e.target.value)} placeholder="Write a comment…" rows={3} style={{ marginBottom:'.65rem' }}/>
                    <div style={{ display:'flex', alignItems:'center', gap:'.75rem' }}>
                      {(isAgent || isAdmin || isManager) && (
                        <label style={{ display:'flex', alignItems:'center', gap:'.35rem', fontSize:'.85rem', cursor:'pointer' }}>
                          <input type="checkbox" checked={isInternal} onChange={e => setIsInternal(e.target.checked)}/>
                          <Lock size={13}/> Internal note
                        </label>
                      )}
                      <button className="btn btn-primary" type="submit" disabled={submitting || !comment.trim()} style={{ marginLeft:'auto' }}>
                        <Send size={14}/>
                        {submitting ? 'Posting…' : 'Post'}
                      </button>
                    </div>
                  </form>
                </>
              )}

              {tab === 'timeline' && (
                <div style={{ display:'flex', flexDirection:'column', gap:'.75rem' }}>
                  {timeline.length === 0 && <p style={{ color:'var(--color-text-muted)', textAlign:'center' }}>No activity yet</p>}
                  {timeline.map(h => (
                    <div key={h.id} style={{ display:'flex', gap:.75+'rem', alignItems:'flex-start' }}>
                      <div style={{ width:8, height:8, borderRadius:'50%', background:'var(--color-primary)', marginTop:6, flexShrink:0 }}/>
                      <div>
                        <span style={{ fontWeight:500, fontSize:'.875rem' }}>{h.description}</span>
                        {h.oldValue && h.newValue && (
                          <span style={{ fontSize:'.8rem', color:'var(--color-text-muted)', marginLeft:'.5rem' }}>
                            {h.oldValue} <ArrowRight size={10}/> {h.newValue}
                          </span>
                        )}
                        <div style={{ fontSize:'.75rem', color:'var(--color-text-light)', marginTop:'.2rem' }}>
                          {h.changedBy?.fullName}{h.changedBy?.role ? ` (${ROLE_LABEL[h.changedBy.role] || h.changedBy.role})` : ''} · {timeAgo(h.createdAt)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div style={{ display:'flex', flexDirection:'column', gap:'1rem' }}>
          {/* Status change */}
          {canChangeStatus && nextStatuses.length > 0 && (
            <div className="card" style={{ display:'flex', flexDirection:'column', gap:'.7rem' }}>
              <p className="form-label" style={{ marginBottom:0 }}>Change Status</p>
              <select className="form-input form-select" value="" onChange={handleStatusChange}>
                <option value="">Select new status</option>
                {nextStatuses.map(s => (
                  <option key={s} value={s}>
                    {s === 'RESOLVED' ? 'Completed (requires Proof PDF)' : s.replace(/_/g,' ')}
                  </option>
                ))}
              </select>
              {nextStatuses.includes('RESOLVED') && (
                <button
                  type="button"
                  className="btn btn-primary w-full"
                  onClick={() => setPendingResolutionStatus('RESOLVED')}
                >
                  <FileCheck2 size={15}/> Mark Completed (Upload Proof PDF)
                </button>
              )}
              <p style={{ fontSize:'.74rem', color:'var(--color-text-muted)', margin:0, lineHeight:1.45 }}>
                To complete this request, upload a Resolution Report PDF with the fix details and optional amount (₹).
              </p>
            </div>
          )}

          {/* Assign (admin only — chooses manager or agent based on the problem) */}
          {isAdmin && (
            <div className="card">
              <p className="form-label" style={{ marginBottom:'.5rem' }}>Assign To</p>
              <select className="form-input form-select" value={request.assignedTo?.id || ''} onChange={handleAssign}>
                <option value="">Unassigned</option>
                {agents.map(a => (
                  <option key={a.id} value={a.id}>
                    {a.fullName} — {ROLE_LABEL[a.role] || a.role}
                  </option>
                ))}
              </select>
              <p style={{ fontSize:'.75rem', color:'var(--color-text-muted)', marginTop:'.55rem', lineHeight:1.45 }}>
                Assign this request to a Support Agent or Manager. Only they can update its status and upload the resolution PDF.
              </p>
            </div>
          )}

          {/* Reopen (employee verifying a resolved request) */}
          {isEmployee && request.status === 'RESOLVED' && request.createdBy?.id === profile?.id && (
            <div className="card">
              <button className="btn btn-secondary w-full" onClick={handleReopen}>
                Reopen Request
              </button>
            </div>
          )}

          {/* SLA */}
          <div className="card">
            <p style={{ fontWeight:600, marginBottom:'.85rem', fontSize:'.9rem' }}>SLA Status</p>
            <SlaIndicator requestId={id}/>
          </div>

          {/* Resolution Report PDF highlight card */}
          {(hasResolutionPdf || request.resolutionAmount != null) && (
            <div className="card" style={{ border: '1px solid rgba(197,160,89,0.55)' }}>
              <p style={{ fontWeight: 700, fontSize: '.9rem', display: 'flex', alignItems: 'center', gap: '.45rem', marginBottom: '.75rem' }}>
                <FileCheck2 size={16} style={{ color: 'var(--color-gold)' }}/> Resolution Report (PDF)
              </p>
              {request.resolutionAmount != null && (
                <div style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  padding: '.55rem .75rem', marginBottom: '.7rem', borderRadius: 'var(--radius-sm)',
                  background: 'var(--color-gold-soft)', border: '1px solid rgba(197,160,89,0.4)',
                  fontSize: '.84rem',
                }}>
                  <span style={{ color: 'var(--color-text-muted)', fontWeight: 600 }}>Resolution Cost</span>
                  <span style={{ color: 'var(--color-text)', fontWeight: 800 }}>
                    ₹{Number(request.resolutionAmount).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
              )}
              <AttachmentList requestId={id} refreshKey={mediaVersion} purposeFilter="RESOLUTION" emptyText="No resolution report uploaded yet"/>
            </div>
          )}

          {/* Attachments (expanded by default so Admin/Manager/Agent see immediately) */}
          <div className="card" style={{ padding:0, overflow:'hidden' }}>
            <button onClick={() => setShowAttachments(s => !s)}
              style={{ width:'100%', display:'flex', alignItems:'center', justifyContent:'space-between',
                padding:'.9rem 1rem', background:'none', border:'none', cursor:'pointer',
                fontWeight:600, fontSize:'.9rem', color:'var(--color-text)' }}>
              <span style={{ display:'flex', alignItems:'center', gap:'.5rem' }}>
                <Paperclip size={15}/> Attachments (Images / PDFs)
              </span>
              <ChevronDown size={16} style={{
                color:'var(--color-text-muted)',
                transform: showAttachments ? 'rotate(180deg)' : 'none',
                transition:'transform .2s ease',
              }}/>
            </button>
            {showAttachments && (
              <div style={{ padding:'0 1rem 1rem', display:'flex', flexDirection:'column', gap:'1rem' }}>
                <AttachmentList
                  requestId={id}
                  refreshKey={mediaVersion}
                  onLoaded={list => setHasResolutionPdf(list.some(a => a.purpose === 'RESOLUTION'))}
                />
                {!isAdmin && <FileUpload requestId={id} onUploaded={handleMediaUpdated}/>}
              </div>
            )}
          </div>

          {/* Voice messages (expanded by default so Admin/Manager/Agent see immediately) */}
          <div className="card" style={{ padding:0, overflow:'hidden' }}>
            <button onClick={() => setShowVoice(s => !s)}
              style={{ width:'100%', display:'flex', alignItems:'center', justifyContent:'space-between',
                padding:'.9rem 1rem', background:'none', border:'none', cursor:'pointer',
                fontWeight:600, fontSize:'.9rem', color:'var(--color-text)' }}>
              <span style={{ display:'flex', alignItems:'center', gap:'.5rem' }}>
                <Mic size={15}/> Voice Messages
              </span>
              <ChevronDown size={16} style={{
                color:'var(--color-text-muted)',
                transform: showVoice ? 'rotate(180deg)' : 'none',
                transition:'transform .2s ease',
              }}/>
            </button>
            {showVoice && (
              <div style={{ padding:'0 1rem 1rem', display:'flex', flexDirection:'column', gap:'1rem' }}>
                <VoiceRecordingList requestId={id} refreshKey={mediaVersion}/>
                {!isAdmin && <VoiceRecorder requestId={id} onSaved={handleMediaUpdated}/>}
              </div>
            )}
          </div>

          {/* Details */}
          <div className="card">
            <p style={{ fontWeight:600, marginBottom:'.85rem', fontSize:'.9rem' }}>Details</p>
            {[
              { label:'Created by', value: request.createdBy?.fullName },
              { label:'Assigned to', value: request.assignedTo
                  ? `${request.assignedTo.fullName} (${ROLE_LABEL[request.assignedTo.role] || request.assignedTo.role})`
                  : 'Unassigned' },
              { label:'Department', value: request.department?.name },
              { label:'Category',   value: request.category?.name || '—' },
              ...(request.resolutionAmount != null ? [{
                label:'Resolution Cost',
                value: `₹${Number(request.resolutionAmount).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
              }] : []),
              { label:'Due Date',   value: formatDateTime(request.dueDate) },
              { label:'Created',    value: formatDateTime(request.createdAt) },
              { label:'Updated',    value: formatDateTime(request.updatedAt) },
            ].map(({ label, value }) => (
              <div key={label} style={{ display:'flex', justifyContent:'space-between', fontSize:'.82rem', marginBottom:'.5rem' }}>
                <span style={{ color:'var(--color-text-muted)' }}>{label}</span>
                <span style={{ fontWeight:500, textAlign:'right', maxWidth:160 }}>{value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
