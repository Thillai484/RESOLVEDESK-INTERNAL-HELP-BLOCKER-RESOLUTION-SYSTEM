import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { blockersApi, directoryApi } from '../../services/api'
import api from '../../services/api'
import { uploadToStorage, fileApi } from '../../services/fileApi'
import { useToast } from '../../hooks/useToast'
import ToastContainer from '../../components/common/Toast'
import { formatFileSize } from '../../utils/formatters'
import {
  ChevronLeft, Upload, X, FileText, Image as ImageIcon,
  Mic, Square, Play, Pause, Trash2, ShieldAlert,
} from 'lucide-react'

const ACCEPT = '.pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.png,.jpg,.jpeg,.gif,.webp'
const ALLOWED_EXT = new Set(['pdf','doc','docx','xls','xlsx','csv','txt','png','jpg','jpeg','gif','webp'])
const MAX_MB = 50

function getPreferredMimeType() {
  if (typeof MediaRecorder === 'undefined' || !MediaRecorder.isTypeSupported) return ''
  if (MediaRecorder.isTypeSupported('audio/webm')) return 'audio/webm'
  if (MediaRecorder.isTypeSupported('audio/ogg')) return 'audio/ogg'
  if (MediaRecorder.isTypeSupported('audio/mp4')) return 'audio/mp4'
  return ''
}

const fmtSec = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

export default function NewBlockerPage() {
  const navigate = useNavigate()
  const { toasts, success, error: showError, warning } = useToast()
  const [depts, setDepts] = useState([])
  const [resolvers, setResolvers] = useState([])
  const [loading, setLoading] = useState(false)
  const [statusText, setStatusText] = useState('')
  const [form, setForm] = useState({
    title: '', description: '', affectedDepartmentId: '', affectedEmployeesCount: 1,
    affectedProject: '', affectedProcess: '', startDate: '', durationDays: '',
    priority: 'MEDIUM', impactDescription: '', responsibleOwnerId: '',
  })

  // Staged proof / evidence files
  const fileInputRef = useRef(null)
  const [dragging, setDragging] = useState(false)
  const [evidenceFiles, setEvidenceFiles] = useState([]) // { file, previewUrl }
  const [fileError, setFileError] = useState(null)

  // Staged voice recording
  const [recState, setRecState] = useState('idle') // idle | recording | preview
  const [recDuration, setRecDuration] = useState(0)
  const [recBlob, setRecBlob] = useState(null)
  const [recUrl, setRecUrl] = useState(null)
  const [recPlaying, setRecPlaying] = useState(false)
  const [recError, setRecError] = useState(null)
  const mediaRef = useRef(null)
  const chunksRef = useRef([])
  const timerRef = useRef(null)
  const audioElRef = useRef(null)

  useEffect(() => {
    api.get('/departments').then(r => setDepts(r.data || [])).catch(() => {})
    directoryApi.resolvers().then(r => setResolvers(r.data || [])).catch(() => {})
    return () => {
      clearInterval(timerRef.current)
      if (mediaRef.current) mediaRef.current.stream?.getTracks().forEach(t => t.stop())
    }
  }, [])

  // Revoke object URLs on unmount
  useEffect(() => () => {
    evidenceFiles.forEach(item => { if (item.previewUrl) URL.revokeObjectURL(item.previewUrl) })
    if (recUrl) URL.revokeObjectURL(recUrl)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  /* ── Proof / Evidence file handling ─────────────────────── */
  const addEvidence = (fileList) => {
    setFileError(null)
    const rejected = []
    const accepted = []
    for (const f of Array.from(fileList)) {
      const ext = (f.name.split('.').pop() || '').toLowerCase()
      if (!ALLOWED_EXT.has(ext)) { rejected.push(`${f.name}: file type not allowed`); continue }
      if (f.size === 0) { rejected.push(`${f.name}: file is empty`); continue }
      if (f.size > MAX_MB * 1024 * 1024) { rejected.push(`${f.name}: exceeds ${MAX_MB} MB`); continue }
      const previewUrl = f.type?.startsWith('image/') ? URL.createObjectURL(f) : null
      accepted.push({ file: f, previewUrl })
    }
    if (rejected.length) setFileError(rejected.join(' · '))
    if (accepted.length) setEvidenceFiles(prev => [...prev, ...accepted])
  }

  const removeEvidence = (idx) => {
    setEvidenceFiles(prev => {
      const target = prev[idx]
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl)
      return prev.filter((_, i) => i !== idx)
    })
  }

  /* ── Voice recording handling ───────────────────────────── */
  const startRecording = async () => {
    setRecError(null)
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setRecError('Voice recording is not supported in this browser.')
      return
    }
    try {
      const mimeType = getPreferredMimeType()
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream)
      const effectiveMime = mimeType || recorder.mimeType || 'audio/webm'
      chunksRef.current = []
      recorder.ondataavailable = e => { if (e.data.size > 0) chunksRef.current.push(e.data) }
      recorder.onstop = () => {
        const b = new Blob(chunksRef.current, { type: effectiveMime })
        stream.getTracks().forEach(t => t.stop())
        if (b.size === 0) {
          setRecError('Recording was empty. Please try speaking again.')
          setRecState('idle')
          return
        }
        setRecBlob(b)
        setRecUrl(URL.createObjectURL(b))
        setRecState('preview')
      }
      recorder.start(250)
      mediaRef.current = recorder
      setRecDuration(0)
      timerRef.current = setInterval(() => setRecDuration(d => d + 1), 1000)
      setRecState('recording')
    } catch {
      setRecError('Microphone access denied. Please allow microphone access to record voice evidence.')
    }
  }

  const stopRecording = () => {
    clearInterval(timerRef.current)
    mediaRef.current?.stop()
  }

  const discardRecording = () => {
    audioElRef.current?.pause()
    if (recUrl) URL.revokeObjectURL(recUrl)
    setRecUrl(null); setRecBlob(null); setRecDuration(0); setRecPlaying(false); setRecState('idle')
  }

  const togglePlayPreview = () => {
    if (!audioElRef.current) return
    if (recPlaying) { audioElRef.current.pause(); setRecPlaying(false) }
    else { audioElRef.current.play().then(() => setRecPlaying(true)).catch(() => setRecError('Could not play audio preview.')) }
  }

  /* ── Submit blocker + upload proof & voice ──────────────── */
  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.title.trim() || !form.affectedDepartmentId) {
      showError('Title and Affected Department are required'); return
    }
    if (recState === 'recording') {
      showError('Please stop your voice recording before submitting.'); return
    }

    setLoading(true)
    setStatusText('Creating blocker report…')
    let createdId = null
    const uploadWarnings = []

    try {
      const res = await blockersApi.create({
        ...form,
        responsibleOwnerId: form.responsibleOwnerId || null,
        affectedEmployeesCount: parseInt(form.affectedEmployeesCount, 10) || 0,
        durationDays: form.durationDays ? parseInt(form.durationDays, 10) : null,
        startDate: form.startDate || null,
      })
      createdId = res.data.id

      // Upload proof / evidence files
      for (let i = 0; i < evidenceFiles.length; i++) {
        const { file } = evidenceFiles[i]
        setStatusText(`Uploading proof (${i + 1}/${evidenceFiles.length})…`)
        try {
          const { storagePath, downloadUrl } = await uploadToStorage(file, `blockers/${createdId}/evidence`)
          await fileApi.saveAttachment({
            blockerId: createdId,
            fileName: file.name,
            fileType: file.type,
            fileSize: file.size,
            storagePath,
            downloadUrl,
          })
        } catch (err) {
          uploadWarnings.push(`Could not upload ${file.name}: ${err.response?.data?.message || err.message}`)
        }
      }

      // Upload voice message
      if (recBlob) {
        setStatusText('Uploading voice message…')
        try {
          const type = (recBlob.type || 'audio/webm').split(';')[0]
          const ext = type.includes('ogg') ? 'ogg' : type.includes('mp4') ? 'm4a' : 'webm'
          const voiceFile = new File([recBlob], `blocker_voice_${Date.now()}.${ext}`, { type })
          const { storagePath, downloadUrl } = await uploadToStorage(voiceFile, `blockers/${createdId}/voice`)
          await fileApi.saveVoice({
            blockerId: createdId,
            storagePath,
            downloadUrl,
            durationSeconds: Math.max(1, recDuration),
          })
        } catch (err) {
          uploadWarnings.push(`Could not upload voice message: ${err.response?.data?.message || err.message}`)
        }
      }

      if (uploadWarnings.length) {
        warning(`Blocker created, but some media failed: ${uploadWarnings.join(' · ')}`)
      } else {
        success('Blocker reported with all attached evidence')
      }
      setTimeout(() => navigate(`/blockers/${createdId}`), 600)
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to report blocker')
      setLoading(false)
      setStatusText('')
    }
  }

  return (
    <div className="page-container" style={{ maxWidth: 780 }}>
      <ToastContainer toasts={toasts}/>
      <div style={{ marginBottom: '1.5rem' }}>
        <button className="btn btn-ghost" onClick={() => navigate('/blockers')} style={{ marginBottom: '.75rem', paddingLeft: 0 }}>
          <ChevronLeft size={16}/> Back to Blockers
        </button>
        <div style={{ display: 'flex', alignItems: 'center', gap: '.65rem' }}>
          <div style={{
            width: 38, height: 38, borderRadius: 10,
            background: 'var(--color-gold-soft)', border: '1px solid rgba(197,160,89,0.35)',
            color: 'var(--color-gold)', display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <ShieldAlert size={19}/>
          </div>
          <div>
            <h1 className="page-title" style={{ marginBottom: 0 }}>Report a Blocker</h1>
            <p className="page-subtitle">Document the blocker, attach proof/evidence, and optionally record a voice note</p>
          </div>
        </div>
      </div>

      <form className="card" onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
        <div className="form-group">
          <label className="form-label">Title <span style={{ color: 'var(--color-danger)' }}>*</span></label>
          <input className="form-input" value={form.title} onChange={e => set('title', e.target.value)} placeholder="Brief title of the blocker" required/>
        </div>

        <div className="form-group">
          <label className="form-label">Description</label>
          <textarea className="form-input form-textarea" rows={4} value={form.description} onChange={e => set('description', e.target.value)} placeholder="Describe the blocker in detail…"/>
        </div>

        <div className="grid-2">
          <div className="form-group">
            <label className="form-label">Affected Department <span style={{ color: 'var(--color-danger)' }}>*</span></label>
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
          <label className="form-label">Send To (Support Agent / Manager)</label>
          <select className="form-input form-select" value={form.responsibleOwnerId} onChange={e => set('responsibleOwnerId', e.target.value)}>
            <option value="">Let Admin monitor &amp; route</option>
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
            Admin always monitors blockers. Pick a Support Agent or Manager to notify them directly.
          </span>
        </div>

        <div className="form-group">
          <label className="form-label">Impact Description</label>
          <textarea className="form-input form-textarea" rows={3} value={form.impactDescription} onChange={e => set('impactDescription', e.target.value)} placeholder="Describe the business impact…"/>
        </div>

        {/* ── Proof / Evidence Upload Section ───────────────────────── */}
        <div style={{
          padding: '1.1rem', borderRadius: 'var(--radius-md)',
          background: 'var(--color-surface-2)', border: '1px solid var(--color-border)',
          display: 'flex', flexDirection: 'column', gap: '.75rem',
        }}>
          <div>
            <div style={{ fontWeight: 700, fontSize: '.9rem', color: 'var(--color-text)', display: 'flex', alignItems: 'center', gap: '.45rem' }}>
              <ImageIcon size={16} style={{ color: 'var(--color-gold)' }}/> Proof / Evidence (Optional)
            </div>
            <div style={{ fontSize: '.78rem', color: 'var(--color-text-muted)', marginTop: '.15rem' }}>
              Attach screenshots, error logs, PDFs, or photos proving the blocker.
            </div>
          </div>

          <div
            onDragOver={e => { e.preventDefault(); setDragging(true) }}
            onDragLeave={() => setDragging(false)}
            onDrop={e => { e.preventDefault(); setDragging(false); addEvidence(e.dataTransfer.files) }}
            onClick={() => fileInputRef.current?.click()}
            style={{
              border: `2px dashed ${dragging ? 'var(--color-gold)' : 'var(--color-border-strong)'}`,
              borderRadius: 'var(--radius-sm)',
              padding: '1.25rem',
              textAlign: 'center',
              cursor: 'pointer',
              background: dragging ? 'var(--color-gold-soft)' : 'var(--color-surface)',
              transition: 'var(--transition)',
            }}
          >
            <Upload size={22} style={{ color: 'var(--color-gold)', margin: '0 auto .4rem' }}/>
            <p style={{ fontSize: '.85rem', color: 'var(--color-text-muted)' }}>
              Drag &amp; drop proof files or <span style={{ color: 'var(--color-primary)', fontWeight: 600 }}>browse</span>
            </p>
            <p style={{ fontSize: '.72rem', color: 'var(--color-text-light)', marginTop: '.2rem' }}>
              Images (PNG, JPG, GIF, WebP), PDF, Word, Excel, TXT/CSV · Max {MAX_MB} MB
            </p>
          </div>
          <input
            ref={fileInputRef} type="file" multiple accept={ACCEPT} hidden
            onChange={e => { addEvidence(e.target.files); e.target.value = '' }}
          />

          {fileError && (
            <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', color: '#DC2626', borderRadius: 'var(--radius-sm)', padding: '.5rem .75rem', fontSize: '.78rem' }}>
              {fileError}
            </div>
          )}

          {evidenceFiles.length > 0 && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '.65rem' }}>
              {evidenceFiles.map((item, idx) => (
                <div key={idx} style={{
                  position: 'relative', borderRadius: 'var(--radius-sm)', overflow: 'hidden',
                  border: '1px solid var(--color-border)', background: 'var(--color-surface)',
                  padding: '.5rem', display: 'flex', flexDirection: 'column', gap: '.35rem',
                }}>
                  {item.previewUrl ? (
                    <img
                      src={item.previewUrl} alt={item.file.name}
                      style={{ width: '100%', height: 96, objectFit: 'cover', borderRadius: 6 }}
                    />
                  ) : (
                    <div style={{
                      height: 60, display: 'flex', alignItems: 'center', justifyContent: 'center',
                      background: 'var(--color-surface-2)', borderRadius: 6, color: 'var(--color-text-muted)',
                    }}>
                      <FileText size={22}/>
                    </div>
                  )}
                  <div className="truncate" style={{ fontSize: '.78rem', fontWeight: 600 }}>{item.file.name}</div>
                  <div style={{ fontSize: '.7rem', color: 'var(--color-text-muted)' }}>{formatFileSize(item.file.size)}</div>
                  <button
                    type="button" onClick={() => removeEvidence(idx)}
                    aria-label={`Remove ${item.file.name}`}
                    style={{
                      position: 'absolute', top: 6, right: 6, width: 22, height: 22,
                      borderRadius: '50%', background: 'rgba(7,19,38,0.75)', color: '#fff',
                      border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
                    }}
                  >
                    <X size={12}/>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ── Voice Message Section ─────────────────────────────────── */}
        <div style={{
          padding: '1.1rem', borderRadius: 'var(--radius-md)',
          background: 'var(--color-surface-2)', border: '1px solid var(--color-border)',
          display: 'flex', flexDirection: 'column', gap: '.65rem',
        }}>
          <div>
            <div style={{ fontWeight: 700, fontSize: '.9rem', color: 'var(--color-text)', display: 'flex', alignItems: 'center', gap: '.45rem' }}>
              <Mic size={16} style={{ color: 'var(--color-gold)' }}/> Voice Message (Optional)
            </div>
            <div style={{ fontSize: '.78rem', color: 'var(--color-text-muted)', marginTop: '.15rem' }}>
              Explain the blocker quickly in your own voice so support understands the urgency.
            </div>
          </div>

          {recError && (
            <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', color: '#DC2626', borderRadius: 'var(--radius-sm)', padding: '.5rem .75rem', fontSize: '.78rem' }}>
              {recError}
            </div>
          )}

          {recState === 'idle' && (
            <button type="button" className="btn btn-secondary" onClick={startRecording} style={{ alignSelf: 'flex-start' }}>
              <Mic size={15}/> Record Voice Message
            </button>
          )}

          {recState === 'recording' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '.85rem' }}>
              <div style={{ width: 10, height: 10, borderRadius: '50%', background: 'var(--color-danger)', animation: 'pulse 1s infinite' }}/>
              <span style={{ fontWeight: 600, fontSize: '.88rem', color: 'var(--color-danger)' }}>
                Recording {fmtSec(recDuration)}
              </span>
              <button type="button" className="btn btn-danger btn-sm" onClick={stopRecording}>
                <Square size={13}/> Stop
              </button>
            </div>
          )}

          {recState === 'preview' && recUrl && (
            <div style={{
              display: 'flex', alignItems: 'center', gap: '.75rem',
              padding: '.65rem .9rem', borderRadius: 'var(--radius-sm)',
              background: 'var(--color-surface)', border: '1px solid var(--color-border)',
            }}>
              <audio ref={audioElRef} src={recUrl} onEnded={() => setRecPlaying(false)} style={{ display: 'none' }}/>
              <button type="button" className="btn btn-ghost" onClick={togglePlayPreview} style={{ padding: '.35rem .5rem' }} aria-label={recPlaying ? 'Pause' : 'Play'}>
                {recPlaying ? <Pause size={16}/> : <Play size={16}/>}
              </button>
              <span style={{ fontSize: '.85rem', fontWeight: 600 }}>Voice note ready · {fmtSec(recDuration)}</span>
              <button type="button" className="btn btn-ghost" onClick={discardRecording} style={{ marginLeft: 'auto', color: 'var(--color-danger)', padding: '.3rem .5rem' }} aria-label="Discard voice recording">
                <Trash2 size={14}/> Discard
              </button>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', gap: '.75rem', paddingTop: '.5rem', alignItems: 'center' }}>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading && <span className="spinner" style={{ width: 14, height: 14 }}/>}
            {loading ? (statusText || 'Submitting…') : 'Report Blocker'}
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => navigate('/blockers')} disabled={loading}>
            Cancel
          </button>
        </div>
      </form>
    </div>
  )
}
