import { useEffect, useMemo, useRef, useState } from 'react'
import { Mic, Play, Pause, FileText } from 'lucide-react'
import { fileApi } from '../../services/fileApi'
import { timeAgo } from '../../utils/formatters'

function fmt(s) {
  if (!s || !isFinite(s)) return '0:00'
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
}

const BAR_COUNT = 42

/** Deterministic pseudo-random bar heights seeded by recording id */
function barHeights(seed) {
  let h = 0
  for (const ch of String(seed)) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return Array.from({ length: BAR_COUNT }, (_, i) => {
    h = (h * 1103515245 + 12345) >>> 0
    return 18 + (h % 70) // 18–88% heights
  })
}

export default function VoiceRecordingList({ requestId }) {
  const [recordings, setRecordings] = useState([])
  const [loading,    setLoading]    = useState(true)
  const [playingId,  setPlayingId]  = useState(null)
  const [playError,  setPlayError]  = useState(null) // { recId, message }
  const [progress,   setProgress]   = useState({ current: 0, duration: 0 })
  const audioRef = useRef(null)

  useEffect(() => {
    fileApi.getVoice(requestId)
      .then(r => setRecordings(r.data))
      .catch(() => {})
      .finally(() => setLoading(false))
    return () => audioRef.current?.pause()
  }, [requestId])

  const stopAudio = () => {
    audioRef.current?.pause()
    audioRef.current = null
    setPlayingId(null)
    setProgress({ current: 0, duration: 0 })
  }

  const togglePlay = (rec) => {
    if (playingId === rec.id) { stopAudio(); return }
    audioRef.current?.pause()
    setPlayError(null)

    const audio = new Audio(rec.downloadUrl)
    audio.preload = 'metadata'
    audioRef.current = audio
    audio.ontimeupdate = () => setProgress({
      current: audio.currentTime,
      duration: audio.duration || rec.durationSeconds || 0,
    })
    audio.onloadedmetadata = () => setProgress(p => ({ ...p, duration: audio.duration || p.duration }))
    audio.onended = stopAudio
    audio.onerror = () => {
      stopAudio()
      setPlayError({
        recId: rec.id,
        message: rec.downloadUrl
          ? 'This recording could not be played — the audio file may be missing or in an unsupported format.'
          : 'This recording has no audio file attached.',
      })
    }
    audio.play().catch(() => {
      stopAudio()
      setPlayError({ recId: rec.id, message: 'Playback was blocked by the browser. Please try again.' })
    })
    setProgress({ current: 0, duration: rec.durationSeconds || 0 })
    setPlayingId(rec.id)
  }

  if (loading) return <div className="spinner" style={{ width: 18, height: 18 }}/>
  if (recordings.length === 0) return (
    <p style={{ color: 'var(--color-text-muted)', fontSize: '.85rem', fontStyle: 'italic' }}>No voice recordings yet</p>
  )

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '.5rem' }}>
      {recordings.map(rec => {
        const isPlaying = playingId === rec.id
        const heights   = useMemo(() => barHeights(rec.id), [rec.id])
        const pct       = progress.duration ? Math.min(1, progress.current / progress.duration) : 0
        const filled    = Math.round(pct * BAR_COUNT)

        return (
          <div key={rec.id} style={{
            display: 'flex', alignItems: 'center', gap: '.75rem',
            padding: '.7rem 1rem', borderRadius: 'var(--radius-sm)',
            background: 'var(--color-surface-2)', border: '1px solid var(--color-border)',
          }}>
            <button className="btn btn-ghost" onClick={() => togglePlay(rec)}
                    style={{ padding: '.3rem .45rem', flexShrink: 0 }}
                    aria-label={isPlaying ? 'Pause' : 'Play'}>
              {isPlaying ? <Pause size={16}/> : <Play size={16}/>}
            </button>

            {/* Animated waveform timeline */}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '.6rem' }}>
                <div style={{
                  flex: 1, height: 34, display: 'flex', alignItems: 'center',
                  gap: 2, overflow: 'hidden',
                }}>
                  {heights.map((h, i) => {
                    const done = i < filled
                    const head = i === filled && isPlaying
                    return (
                      <span key={i} style={{
                        flex: 1, borderRadius: 2, minWidth: 2,
                        height: `${h}%`,
                        background: done
                          ? 'linear-gradient(180deg,#C9A84C,#A8853F)'
                          : head ? '#C9A84C' : 'var(--color-border)',
                        transition: 'background .15s ease, height .15s ease',
                        animation: isPlaying && (head || (i > filled - 3 && i <= filled))
                          ? `eqBar ${0.5 + (i % 5) * 0.12}s ease-in-out infinite alternate`
                          : 'none',
                        transformOrigin: 'center',
                      }}/>
                    )
                  })}
                </div>
                {isPlaying && (
                  <span className="voice-eq" aria-hidden="true">
                    <i/><i/><i/><i/><i/>
                  </span>
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '.35rem' }}>
                <div style={{ fontSize: '.85rem', fontWeight: 500, color: 'var(--color-text)' }}>
                  Voice message · {fmt(isPlaying ? progress.current : rec.durationSeconds)}
                  {isPlaying && progress.duration > 0 && (
                    <span style={{ color: 'var(--color-text-muted)', fontWeight: 400 }}> / {fmt(progress.duration)}</span>
                  )}
                </div>
                <div style={{ fontSize: '.75rem', color: 'var(--color-text-muted)' }}>
                  {rec.uploadedBy?.fullName} · {timeAgo(rec.createdAt)}
                </div>
              </div>

              {rec.transcription && (
                <div style={{ marginTop: '.5rem', padding: '.5rem .75rem', borderRadius: 'var(--radius-sm)', background: 'var(--color-primary-light)', fontSize: '.82rem', lineHeight: 1.5 }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '.3rem', fontWeight: 500, marginBottom: '.25rem', color: 'var(--color-primary)' }}>
                    <FileText size={12}/> Transcript
                  </span>
                  {rec.transcription}
                </div>
              )}
              {playError?.recId === rec.id && (
                <div style={{ fontSize: '.78rem', color: 'var(--color-danger)', marginTop: '.3rem' }}>
                  {playError.message}
                </div>
              )}
              {rec.transcriptionStatus === 'PENDING' && (
                <div style={{ fontSize: '.75rem', color: 'var(--color-text-muted)', marginTop: '.25rem', fontStyle: 'italic' }}>
                  Transcription pending…
                </div>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
