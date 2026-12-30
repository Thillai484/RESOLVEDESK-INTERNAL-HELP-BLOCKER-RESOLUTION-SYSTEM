import { useEffect, useState } from 'react'
import { Mic, Play, Pause, FileText } from 'lucide-react'
import { fileApi } from '../../services/fileApi'
import { timeAgo } from '../../utils/formatters'
import { useRef } from 'react'

function fmt(s) {
  if (!s) return '—'
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

export default function VoiceRecordingList({ requestId }) {
  const [recordings, setRecordings] = useState([])
  const [loading,    setLoading]    = useState(true)
  const [playing,    setPlaying]    = useState(null)
  const audioRef = useRef(null)

  useEffect(() => {
    fileApi.getVoice(requestId)
      .then(r => setRecordings(r.data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [requestId])

  const togglePlay = (rec) => {
    if (playing === rec.id) {
      audioRef.current?.pause()
      setPlaying(null)
    } else {
      if (audioRef.current) { audioRef.current.pause() }
      audioRef.current = new Audio(rec.downloadUrl)
      audioRef.current.onended = () => setPlaying(null)
      audioRef.current.play()
      setPlaying(rec.id)
    }
  }

  if (loading) return <div className="spinner" style={{ width: 18, height: 18 }}/>
  if (recordings.length === 0) return (
    <p style={{ color: 'var(--color-text-muted)', fontSize: '.85rem', fontStyle: 'italic' }}>No voice recordings yet</p>
  )

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '.5rem' }}>
      {recordings.map(rec => (
        <div key={rec.id} style={{
          display: 'flex', alignItems: 'flex-start', gap: '.75rem',
          padding: '.75rem 1rem', borderRadius: 'var(--radius-sm)',
          background: 'var(--color-surface-2)', border: '1px solid var(--color-border)',
        }}>
          <button className="btn btn-ghost" onClick={() => togglePlay(rec)}
                  style={{ padding: '.3rem .45rem', flexShrink: 0 }}>
            {playing === rec.id ? <Pause size={16}/> : <Play size={16}/>}
          </button>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: '.85rem', fontWeight: 500, color: 'var(--color-text)' }}>
              Voice message · {fmt(rec.durationSeconds)}
            </div>
            <div style={{ fontSize: '.75rem', color: 'var(--color-text-muted)', marginTop: '.15rem' }}>
              {rec.uploadedBy?.fullName} · {timeAgo(rec.createdAt)}
            </div>
            {rec.transcription && (
              <div style={{ marginTop: '.5rem', padding: '.5rem .75rem', borderRadius: 'var(--radius-sm)', background: 'var(--color-primary-light)', fontSize: '.82rem', lineHeight: 1.5 }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '.3rem', fontWeight: 500, marginBottom: '.25rem', color: 'var(--color-primary)' }}>
                  <FileText size={12}/> Transcript
                </span>
                {rec.transcription}
              </div>
            )}
            {rec.transcriptionStatus === 'PENDING' && (
              <div style={{ fontSize: '.75rem', color: 'var(--color-text-muted)', marginTop: '.25rem', fontStyle: 'italic' }}>
                Transcription pending…
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}
