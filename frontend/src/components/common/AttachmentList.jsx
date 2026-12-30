import { useEffect, useState } from 'react'
import { FileText, Image, Download, Trash2, File } from 'lucide-react'
import { fileApi, deleteFromStorage } from '../../services/fileApi'
import { formatFileSize, timeAgo } from '../../utils/formatters'
import { useAuth } from '../../context/AuthContext'

function fileIcon(type) {
  if (!type) return <File size={16}/>
  if (type.startsWith('image/')) return <Image size={16}/>
  return <FileText size={16}/>
}

export default function AttachmentList({ requestId }) {
  const { isAdmin } = useAuth()
  const [attachments, setAttachments] = useState([])
  const [loading,     setLoading]     = useState(true)

  const load = () => {
    fileApi.getAttachments(requestId)
      .then(r => setAttachments(r.data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }

  useEffect(load, [requestId])

  const handleDelete = async (att) => {
    if (!confirm(`Delete "${att.fileName}"?`)) return
    try {
      await deleteFromStorage(att.storagePath)
      await fileApi.deleteAttachment(att.id)
      setAttachments(prev => prev.filter(a => a.id !== att.id))
    } catch (err) {
      console.error('Delete failed:', err)
    }
  }

  if (loading) return <div style={{ padding: '.5rem' }}><div className="spinner" style={{ width: 20, height: 20 }}/></div>
  if (attachments.length === 0) return (
    <p style={{ color: 'var(--color-text-muted)', fontSize: '.85rem', fontStyle: 'italic' }}>No attachments yet</p>
  )

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '.5rem' }}>
      {attachments.map(att => (
        <div key={att.id} style={{
          display: 'flex', alignItems: 'center', gap: '.65rem',
          padding: '.6rem .85rem', borderRadius: 'var(--radius-sm)',
          background: 'var(--color-surface-2)', border: '1px solid var(--color-border)',
        }}>
          <span style={{ color: 'var(--color-text-muted)' }}>{fileIcon(att.fileType)}</span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="truncate" style={{ fontSize: '.85rem', fontWeight: 500 }}>{att.fileName}</div>
            <div style={{ fontSize: '.75rem', color: 'var(--color-text-muted)' }}>
              {formatFileSize(att.fileSize)} · {timeAgo(att.createdAt)} · {att.uploadedBy?.fullName}
            </div>
          </div>
          <a href={att.downloadUrl} target="_blank" rel="noopener noreferrer"
             className="btn btn-ghost" style={{ padding: '.25rem .45rem' }}>
            <Download size={14}/>
          </a>
          {isAdmin && (
            <button className="btn btn-ghost" style={{ padding: '.25rem .45rem', color: 'var(--color-danger)' }}
                    onClick={() => handleDelete(att)}>
              <Trash2 size={14}/>
            </button>
          )}
        </div>
      ))}
    </div>
  )
}
