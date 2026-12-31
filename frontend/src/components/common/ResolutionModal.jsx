import { useRef, useState } from 'react'
import { FileCheck2, Upload, X, AlertCircle } from 'lucide-react'
import { uploadToStorage, fileApi } from '../../services/fileApi'
import { formatFileSize } from '../../utils/formatters'

const MAX_MB = 50

/**
 * Modal required before a Support Agent, Manager, or Admin can mark a
 * Request or Blocker as completed (RESOLVED / CLOSED).
 * Uploads a PDF resolution report (purpose = 'RESOLUTION'), then calls onConfirm(comment).
 */
export default function ResolutionModal({
  entityType = 'request', // 'request' | 'blocker'
  entityId,
  targetStatus = 'RESOLVED',
  titleLabel,
  onClose,
  onConfirm,
}) {
  const inputRef = useRef(null)
  const [pdfFile, setPdfFile] = useState(null)
  const [comment, setComment] = useState('')
  const [amount, setAmount] = useState('')
  const [dragging, setDragging] = useState(false)
  const [busy, setBusy] = useState(false)
  const [step, setStep] = useState('')
  const [error, setError] = useState(null)

  const pickFile = (file) => {
    setError(null)
    if (!file) return
    const isPdfName = /\.pdf$/i.test(file.name || '')
    const isPdfType = !file.type || file.type === 'application/pdf'
    if (!isPdfName || !isPdfType) {
      setError('Only PDF documents (.pdf) are accepted for the resolution report.')
      return
    }
    if (file.size === 0) {
      setError('The selected PDF file is empty.')
      return
    }
    if (file.size > MAX_MB * 1024 * 1024) {
      setError(`PDF exceeds the ${MAX_MB} MB limit.`)
      return
    }
    setPdfFile(file)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!pdfFile) {
      setError('Please upload a Resolution Report PDF to complete this ' + entityType + '.')
      return
    }
    let parsedAmount = null
    if (amount.trim() !== '') {
      const n = Number(amount)
      if (!Number.isFinite(n) || n < 0) {
        setError('Please enter a valid non-negative amount (or leave blank if no cost).')
        return
      }
      parsedAmount = Number(n.toFixed(2))
    }
    setBusy(true)
    setError(null)
    try {
      setStep('Uploading Resolution PDF…')
      const folder = entityType === 'blocker'
        ? `blockers/${entityId}/resolution`
        : `requests/${entityId}/resolution`
      const { storagePath, downloadUrl } = await uploadToStorage(pdfFile, folder)

      setStep('Saving report…')
      await fileApi.saveAttachment({
        requestId:   entityType === 'request' ? entityId : null,
        blockerId:   entityType === 'blocker' ? entityId : null,
        fileName:    pdfFile.name,
        fileType:    'application/pdf',
        fileSize:    pdfFile.size,
        storagePath,
        downloadUrl,
        purpose:     'RESOLUTION',
      })

      setStep(`Marking ${entityType} as ${targetStatus.replace(/_/g, ' ')}…`)
      await onConfirm(
        comment.trim() || `Completed with resolution report: ${pdfFile.name}`,
        parsedAmount
      )
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Could not complete resolution upload.')
      setBusy(false)
      setStep('')
    }
  }

  return (
    <div className="modal-overlay" onClick={() => !busy && onClose()}>
      <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 520 }}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '.6rem' }}>
            <div style={{
              width: 34, height: 34, borderRadius: 9,
              background: 'var(--color-gold-soft)', border: '1px solid rgba(197,160,89,0.4)',
              color: 'var(--color-gold)', display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <FileCheck2 size={18}/>
            </div>
            <div>
              <h3 style={{ fontWeight: 700, fontSize: '1rem', margin: 0 }}>Upload Resolution Report (PDF)</h3>
              <p style={{ fontSize: '.76rem', color: 'var(--color-text-muted)', margin: 0 }}>
                Required to mark {titleLabel || `this ${entityType}`} as {targetStatus.replace(/_/g, ' ')}
              </p>
            </div>
          </div>
          <button className="btn btn-ghost" style={{ padding: '.25rem' }} onClick={onClose} disabled={busy} aria-label="Close">
            <X size={16}/>
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {error && (
              <div style={{
                display: 'flex', alignItems: 'flex-start', gap: '.5rem',
                background: '#FDF2F2', border: '1px solid #F5C2C2', color: '#A32828',
                borderRadius: 'var(--radius-sm)', padding: '.7rem .9rem', fontSize: '.83rem',
              }}>
                <AlertCircle size={15} style={{ flexShrink: 0, marginTop: 2 }}/>
                <span>{error}</span>
              </div>
            )}

            <p style={{ fontSize: '.86rem', color: 'var(--color-text-muted)', lineHeight: 1.55 }}>
              Attach a PDF document summarizing <strong>what was solved</strong>, root cause, and steps taken. It will be shared with the employee, manager, support team, and administrator for this {entityType}.
            </p>

            {/* PDF drop zone */}
            {!pdfFile ? (
              <div
                onDragOver={e => { e.preventDefault(); setDragging(true) }}
                onDragLeave={() => setDragging(false)}
                onDrop={e => { e.preventDefault(); setDragging(false); pickFile(e.dataTransfer.files?.[0]) }}
                onClick={() => inputRef.current?.click()}
                style={{
                  border: `2px dashed ${dragging ? 'var(--color-gold)' : 'var(--color-border-strong)'}`,
                  borderRadius: 'var(--radius-md)',
                  padding: '1.5rem',
                  textAlign: 'center',
                  cursor: 'pointer',
                  background: dragging ? 'var(--color-gold-soft)' : 'var(--color-surface-2)',
                  transition: 'var(--transition)',
                }}
              >
                <Upload size={24} style={{ color: 'var(--color-gold)', margin: '0 auto .45rem' }}/>
                <div style={{ fontSize: '.88rem', fontWeight: 600, color: 'var(--color-text)' }}>
                  Drop Resolution PDF here or <span style={{ color: 'var(--color-primary)' }}>browse</span>
                </div>
                <div style={{ fontSize: '.74rem', color: 'var(--color-text-light)', marginTop: '.2rem' }}>
                  PDF only (.pdf) · Max {MAX_MB} MB
                </div>
              </div>
            ) : (
              <div style={{
                display: 'flex', alignItems: 'center', gap: '.75rem',
                padding: '.8rem 1rem', borderRadius: 'var(--radius-sm)',
                background: 'var(--color-gold-soft)', border: '1px solid rgba(197,160,89,0.45)',
              }}>
                <FileCheck2 size={20} style={{ color: 'var(--color-gold)', flexShrink: 0 }}/>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="truncate" style={{ fontSize: '.86rem', fontWeight: 700 }}>{pdfFile.name}</div>
                  <div style={{ fontSize: '.72rem', color: 'var(--color-text-muted)' }}>PDF · {formatFileSize(pdfFile.size)}</div>
                </div>
                <button type="button" className="btn btn-ghost" onClick={() => setPdfFile(null)} disabled={busy} style={{ padding: '.25rem .45rem' }} aria-label="Remove PDF">
                  <X size={14}/>
                </button>
              </div>
            )}

            <input
              ref={inputRef} type="file" accept=".pdf,application/pdf" hidden
              onChange={e => { pickFile(e.target.files?.[0]); e.target.value = '' }}
            />

            <div className="form-group">
              <label className="form-label">Resolution Amount / Cost (₹) <span style={{ color: 'var(--color-text-light)', fontWeight: 400 }}>(optional)</span></label>
              <input
                type="number"
                min="0"
                step="0.01"
                className="form-input"
                placeholder="e.g. 1500.00 (enter 0 or leave blank if no cost)"
                value={amount}
                onChange={e => setAmount(e.target.value)}
                disabled={busy}
              />
              <span style={{ fontSize: '.74rem', color: 'var(--color-text-muted)' }}>
                Visible to the Administrator and included in the resolution summary.
              </span>
            </div>

            {entityType === 'request' && (
              <div className="form-group">
                <label className="form-label">Resolution Summary (optional comment)</label>
                <textarea
                  className="form-input form-textarea"
                  rows={3}
                  placeholder="Briefly explain the fix applied…"
                  value={comment}
                  onChange={e => setComment(e.target.value)}
                  disabled={busy}
                />
              </div>
            )}
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={busy}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={busy || !pdfFile}>
              {busy && <span className="spinner" style={{ width: 14, height: 14 }}/>}
              {busy ? (step || 'Uploading…') : `Upload PDF & Mark ${targetStatus === 'CLOSED' ? 'Closed' : 'Resolved'}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
