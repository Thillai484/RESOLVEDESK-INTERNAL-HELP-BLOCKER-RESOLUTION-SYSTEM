import { useEffect, useState } from 'react'
import { FileText, Image, Download, Trash2, File, ExternalLink } from 'lucide-react'
import { fileApi, deleteFromStorage } from '../../services/fileApi'
import { formatFileSize, timeAgo } from '../../utils/formatters'
import { useAuth } from '../../context/AuthContext'

const ROLE_LABEL = {
  ADMIN: 'Admin',
  MANAGER: 'Manager',
  SUPPORT_AGENT: 'Support Agent',
  EMPLOYEE: 'Employee',
}

const ROLE_COLORS = {
  ADMIN:         { bg: 'rgba(197,160,89,0.18)', color: '#8F6A21', border: 'rgba(197,160,89,0.4)' },
  MANAGER:       { bg: 'rgba(139,92,246,0.12)', color: '#6D28D9', border: 'rgba(139,92,246,0.3)' },
  SUPPORT_AGENT: { bg: 'rgba(59,130,246,0.12)', color: '#1D4ED8', border: 'rgba(59,130,246,0.3)' },
  EMPLOYEE:      { bg: 'rgba(16,185,129,0.12)', color: '#047857', border: 'rgba(16,185,129,0.3)' },
}

function RoleTag({ role }) {
  if (!role) return null
  const c = ROLE_COLORS[role] || { bg: 'var(--color-surface)', color: 'var(--color-text-muted)', border: 'var(--color-border)' }
  return (
    <span style={{
      fontSize: '.64rem', fontWeight: 700, padding: '1px 6px', borderRadius: 999,
      background: c.bg, color: c.color, border: `1px solid ${c.border}`,
      whiteSpace: 'nowrap', display: 'inline-block', verticalAlign: 'middle',
    }}>
      {ROLE_LABEL[role] || role}
    </span>
  )
}

function isImageType(att) {
  if (att.fileType?.startsWith('image/')) return true
  return /\.(png|jpe?g|gif|webp)$/i.test(att.fileName || '')
}

function isPdfType(att) {
  if (att.fileType === 'application/pdf') return true
  return /\.pdf$/i.test(att.fileName || '')
}

function fileIcon(att) {
  if (isImageType(att)) return <Image size={16}/>
  if (isPdfType(att))   return <FileText size={16} style={{ color: '#B83232' }}/>
  if (!att.fileType)    return <File size={16}/>
  return <FileText size={16}/>
}

export default function AttachmentList({
  requestId,
  blockerId,
  refreshKey = 0,
  emptyText = 'No attachments yet',
  purposeFilter = null, // null = all, 'RESOLUTION' = resolution PDFs only, 'EVIDENCE' = non-resolution
  onLoaded = null,
}) {
  const { isAdmin, profile } = useAuth()
  const [attachments, setAttachments] = useState([])
  const [loading,     setLoading]     = useState(true)
  const [brokenIds,   setBrokenIds]   = useState({})

  const load = () => {
    const req = blockerId
      ? fileApi.getBlockerAttachments(blockerId)
      : fileApi.getAttachments(requestId)
    req
      .then(r => {
        const list = r.data || []
        setAttachments(list)
        if (onLoaded) onLoaded(list)
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }

  useEffect(load, [requestId, blockerId, refreshKey])

  const handleDelete = async (att) => {
    if (!confirm(`Delete "${att.fileName}"?`)) return
    try {
      await fileApi.deleteAttachment(att.id)
      await deleteFromStorage(att.storagePath)
      setAttachments(prev => {
        const next = prev.filter(a => a.id !== att.id)
        if (onLoaded) onLoaded(next)
        return next
      })
    } catch (err) {
      console.error('Delete failed:', err)
    }
  }

  const visible = purposeFilter
    ? attachments.filter(a => (a.purpose || 'EVIDENCE') === purposeFilter)
    : attachments

  if (loading) return <div style={{ padding: '.5rem' }}><div className="spinner" style={{ width: 20, height: 20 }}/></div>
  if (visible.length === 0) return (
    <p style={{ color: 'var(--color-text-muted)', fontSize: '.85rem', fontStyle: 'italic' }}>{emptyText}</p>
  )

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '.65rem' }}>
      {visible.map(att => {
        const isImg = isImageType(att)
        const isPdf = isPdfType(att)
        const isResolution = att.purpose === 'RESOLUTION'
        const canDelete = !isAdmin && profile?.id && att.uploadedBy?.id === profile.id
        return (
          <div key={att.id} style={{
            display: 'flex', flexDirection: 'column', gap: '.5rem',
            padding: '.65rem .85rem', borderRadius: 'var(--radius-sm)',
            background: isResolution ? 'var(--color-gold-soft)' : 'var(--color-surface-2)',
            border: isResolution ? '1px solid rgba(197,160,89,0.5)' : '1px solid var(--color-border)',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '.65rem' }}>
              <span style={{ color: 'var(--color-text-muted)', flexShrink: 0 }}>{fileIcon(att)}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '.45rem', flexWrap: 'wrap' }}>
                  <div className="truncate" style={{ fontSize: '.85rem', fontWeight: 600 }}>{att.fileName}</div>
                  {isResolution && (
                    <span style={{
                      fontSize: '.64rem', fontWeight: 700, letterSpacing: '.06em', textTransform: 'uppercase',
                      padding: '1px 7px', borderRadius: 999,
                      background: 'rgba(197,160,89,0.22)', color: '#8F6A21', border: '1px solid rgba(197,160,89,0.45)',
                    }}>
                      Resolution Report
                    </span>
                  )}
                </div>
                <div style={{ fontSize: '.72rem', color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', gap: '.35rem', flexWrap: 'wrap', marginTop: '.15rem' }}>
                  <span>{formatFileSize(att.fileSize)} · {timeAgo(att.createdAt)} · <strong style={{ fontWeight: 600, color: 'var(--color-text)' }}>{att.uploadedBy?.fullName}</strong></span>
                  <RoleTag role={att.uploadedBy?.role}/>
                </div>
              </div>
              <a
                href={att.downloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-ghost"
                style={{ padding: '.25rem .45rem' }}
                title={isPdf ? 'View PDF' : 'Open / Download'}
                aria-label={isPdf ? `View PDF ${att.fileName}` : `Download ${att.fileName}`}
              >
                <Download size={14}/>
              </a>
              {canDelete && (
                <button
                  className="btn btn-ghost"
                  style={{ padding: '.25rem .45rem', color: 'var(--color-danger)' }}
                  onClick={() => handleDelete(att)}
                  title="Delete attachment"
                  aria-label={`Delete ${att.fileName}`}
                >
                  <Trash2 size={14}/>
                </button>
              )}
            </div>

            {isImg && (
              brokenIds[att.id] ? (
                <div style={{ fontSize: '.75rem', color: 'var(--color-danger)' }}>
                  Image preview unavailable.
                </div>
              ) : (
                <a href={att.downloadUrl} target="_blank" rel="noopener noreferrer" style={{ display: 'block' }} title="Click to view full image">
                  <img
                    src={att.downloadUrl}
                    alt={att.fileName}
                    onError={() => setBrokenIds(b => ({ ...b, [att.id]: true }))}
                    style={{
                      width: '100%', maxHeight: 200, objectFit: 'cover',
                      borderRadius: 6, border: '1px solid var(--color-border)', display: 'block',
                    }}
                  />
                </a>
              )
            )}

            {isPdf && (
              <a
                href={att.downloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: '.4rem',
                  alignSelf: 'flex-start', padding: '.32rem .75rem',
                  borderRadius: 6, fontSize: '.78rem', fontWeight: 600,
                  background: 'rgba(184,50,50,0.08)', color: '#B83232',
                  border: '1px solid rgba(184,50,50,0.22)', textDecoration: 'none',
                }}
              >
                <ExternalLink size={12}/> View PDF
              </a>
            )}
          </div>
        )
      })}
    </div>
  )
}
