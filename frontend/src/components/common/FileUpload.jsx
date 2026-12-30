import { useState, useRef } from 'react'
import { Upload, X, FileText, Image, File, CheckCircle, AlertCircle } from 'lucide-react'
import { uploadToStorage, fileApi } from '../../services/fileApi'
import { formatFileSize } from '../../utils/formatters'

const ACCEPT = '.pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.png,.jpg,.jpeg,.gif,.webp'
const MAX_MB  = 50

function fileIcon(type) {
  if (!type) return <File size={16}/>
  if (type.startsWith('image/')) return <Image size={16}/>
  return <FileText size={16}/>
}

export default function FileUpload({ requestId, onUploaded }) {
  const inputRef              = useRef(null)
  const [files,    setFiles]  = useState([])   // { file, status, progress, error, url }
  const [dragging, setDragging] = useState(false)

  const addFiles = (newFiles) => {
    const valid = Array.from(newFiles).filter(f => {
      if (f.size > MAX_MB * 1024 * 1024) {
        alert(`${f.name} is too large (max ${MAX_MB} MB)`)
        return false
      }
      return true
    })
    setFiles(prev => [...prev, ...valid.map(f => ({ file: f, status: 'idle', progress: 0 }))])
  }

  const upload = async (index) => {
    const item = files[index]
    setFiles(prev => prev.map((f, i) => i === index ? { ...f, status: 'uploading', progress: 0 } : f))

    try {
      const { storagePath, downloadUrl } = await uploadToStorage(
        item.file,
        `requests/${requestId}/attachments`,
        (pct) => setFiles(prev => prev.map((f, i) => i === index ? { ...f, progress: pct } : f))
      )

      await fileApi.saveAttachment({
        requestId,
        fileName:    item.file.name,
        fileType:    item.file.type,
        fileSize:    item.file.size,
        storagePath,
        downloadUrl,
      })

      setFiles(prev => prev.map((f, i) => i === index ? { ...f, status: 'done', progress: 100 } : f))
      if (onUploaded) onUploaded()
    } catch (err) {
      setFiles(prev => prev.map((f, i) =>
        i === index ? { ...f, status: 'error', error: err.message } : f))
    }
  }

  const uploadAll = () => {
    files.forEach((f, i) => { if (f.status === 'idle') upload(i) })
  }

  const remove = (index) => setFiles(prev => prev.filter((_, i) => i !== index))

  const hasIdle = files.some(f => f.status === 'idle')

  return (
    <div>
      {/* Drop zone */}
      <div
        onDragOver={e => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={e => { e.preventDefault(); setDragging(false); addFiles(e.dataTransfer.files) }}
        onClick={() => inputRef.current?.click()}
        style={{
          border: `2px dashed ${dragging ? 'var(--color-primary)' : 'var(--color-border)'}`,
          borderRadius: 'var(--radius-md)',
          padding: '1.5rem',
          textAlign: 'center',
          cursor: 'pointer',
          background: dragging ? 'var(--color-primary-light)' : 'var(--color-surface-2)',
          transition: 'var(--transition)',
        }}
      >
        <Upload size={24} style={{ color: 'var(--color-text-muted)', margin: '0 auto .5rem' }}/>
        <p style={{ fontSize: '.875rem', color: 'var(--color-text-muted)' }}>
          Drag & drop files or <span style={{ color: 'var(--color-primary)', fontWeight: 500 }}>browse</span>
        </p>
        <p style={{ fontSize: '.75rem', color: 'var(--color-text-light)', marginTop: '.25rem' }}>
          PDF, Word, Excel, images · Max {MAX_MB} MB
        </p>
      </div>
      <input ref={inputRef} type="file" multiple accept={ACCEPT} style={{ display: 'none' }}
             onChange={e => addFiles(e.target.files)}/>

      {/* File list */}
      {files.length > 0 && (
        <div style={{ marginTop: '.75rem', display: 'flex', flexDirection: 'column', gap: '.5rem' }}>
          {files.map((item, i) => (
            <div key={i} style={{
              display: 'flex', alignItems: 'center', gap: '.65rem',
              padding: '.6rem .85rem', borderRadius: 'var(--radius-sm)',
              background: 'var(--color-surface-2)', border: '1px solid var(--color-border)',
            }}>
              <span style={{ color: 'var(--color-text-muted)' }}>{fileIcon(item.file.type)}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="truncate" style={{ fontSize: '.85rem', fontWeight: 500 }}>{item.file.name}</div>
                <div style={{ fontSize: '.75rem', color: 'var(--color-text-muted)' }}>{formatFileSize(item.file.size)}</div>
                {item.status === 'uploading' && (
                  <div style={{ marginTop: '.3rem', height: 4, background: 'var(--color-border)', borderRadius: 2 }}>
                    <div style={{ height: '100%', width: `${item.progress}%`, background: 'var(--color-primary)', borderRadius: 2, transition: 'width .2s' }}/>
                  </div>
                )}
                {item.status === 'error' && (
                  <div style={{ fontSize: '.75rem', color: 'var(--color-danger)', marginTop: '.2rem' }}>{item.error}</div>
                )}
              </div>
              {item.status === 'done'      && <CheckCircle size={16} color="var(--color-success)"/>}
              {item.status === 'error'     && <AlertCircle size={16} color="var(--color-danger)"/>}
              {item.status === 'uploading' && <div className="spinner" style={{ width: 14, height: 14 }}/>}
              {item.status === 'idle'      && (
                <button className="btn btn-ghost" style={{ padding: '.2rem .4rem' }} onClick={() => remove(i)}>
                  <X size={14}/>
                </button>
              )}
            </div>
          ))}

          {hasIdle && (
            <button className="btn btn-primary" onClick={uploadAll} style={{ alignSelf: 'flex-start', marginTop: '.25rem' }}>
              <Upload size={14}/> Upload {files.filter(f => f.status === 'idle').length} file{files.filter(f => f.status === 'idle').length !== 1 ? 's' : ''}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
