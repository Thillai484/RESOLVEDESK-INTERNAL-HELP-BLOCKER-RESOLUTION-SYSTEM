import { useEffect, useMemo, useRef, useState } from 'react'
import { Play, Pause, FileText } from 'lucide-react'
import { fileApi } from '../../services/fileApi'
import { timeAgo } from '../../utils/formatters'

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

function fmt(s) {
  if (!s || !isFinite(s)) return '0:00'
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
}

const BAR_COUNT = 42

/** Deterministic pseudo-random bar heights seeded by recording id */
function barHeights(seed) {
  let h = 0
  for (const ch of String(seed)) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return Array.from({ length: BAR_COUNT }, () => {
    h = (h * 1103515245 + 12345) >>> 0
    return 18 + (h % 70) // 18–88% heights
  })
}

function VoiceRecordingRow({
  rec,
  isPlaying,
  isActive,
  progress,
  playError,
  onTogglePlay,
  onSeek,
}) {
  const heights = useMemo(() => barHeights(rec.id), [rec.id])
  const duration = isActive && progress.duration > 0 ? progress.duration : (rec.durationSeconds || 0)
  const current = isActive ? progress.current : 0
  const pct = duration ? Math.min(1, current / duration) : 0
  const filled = Math.round(pct * BAR_COUNT)

  const handleBarClick = (e) => {
    if (!duration || !onSeek) return
    const rect = e.currentTarget.getBoundingClientRect()
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
    onSeek(rec, ratio * duration)
  }

  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: '.75rem',
      padding: '.7rem 1rem', borderRadius: 'var(--radius-sm)',
      background: 'var(--color-surface-2)', border: '1px solid var(--color-border)',
    }}>
      <button className="btn btn-ghost" onClick={() => onTogglePlay(rec)}
              style={{ padding: '.3rem .45rem', flexShrink: 0 }}
              aria-label={isPlaying ? 'Pause' : 'Play'}>
        {isPlaying ? <Pause size={16}/> : <Play size={16}/>}
      </button>

      {/* Animated waveform timeline */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '.6rem' }}>
          <div
            onClick={handleBarClick}
            role="progressbar"
            aria-valuenow={Math.round(pct * 100)}
            aria-valuemin={0}
            aria-valuemax={100}
            style={{
              flex: 1, height: 34, display: 'flex', alignItems: 'center',
              gap: 2, overflow: 'hidden', cursor: duration ? 'pointer' : 'default',
            }}
          >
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

        <div style={{ display: 'flex', flexDirection: 'column', gap: '.15rem', marginTop: '.35rem' }}>
          <div style={{ fontSize: '.82rem', fontWeight: 500, color: 'var(--color-text)', whiteSpace: 'nowrap' }}>
            Voice message · {fmt(isActive ? current : rec.durationSeconds)}
            {duration > 0 && isActive && (
              <span style={{ color: 'var(--color-text-muted)', fontWeight: 400 }}> / {fmt(duration)}</span>
            )}
          </div>
          <div style={{ fontSize: '.72rem', color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', gap: '.35rem', flexWrap: 'wrap' }}>
            <span><strong style={{ fontWeight: 600, color: 'var(--color-text)' }}>{rec.uploadedBy?.fullName}</strong></span>
            {rec.uploadedBy?.role && (() => {
              const rc = ROLE_COLORS[rec.uploadedBy.role] || { bg: 'var(--color-surface)', color: 'var(--color-text-muted)', border: 'var(--color-border)' }
              return (
                <span style={{
                  fontSize: '.62rem', fontWeight: 700, padding: '1px 6px', borderRadius: 999,
                  background: rc.bg, color: rc.color, border: `1px solid ${rc.border}`,
                  whiteSpace: 'nowrap',
                }}>
                  {ROLE_LABEL[rec.uploadedBy.role] || rec.uploadedBy.role}
                </span>
              )
            })()}
            <span>· {timeAgo(rec.createdAt)}</span>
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
}

export default function VoiceRecordingList({ requestId, blockerId, refreshKey = 0 }) {
  const [recordings, setRecordings] = useState([])
  const [loading,    setLoading]    = useState(true)
  const [activeId,   setActiveId]   = useState(null)
  const [playingId,  setPlayingId]  = useState(null)
  const [playError,  setPlayError]  = useState(null) // { recId, message }
  const [progress,   setProgress]   = useState({ current: 0, duration: 0 })
  const audioRef = useRef(null)

  useEffect(() => {
    const req = blockerId
      ? fileApi.getBlockerVoice(blockerId)
      : fileApi.getVoice(requestId)
    req
      .then(r => setRecordings(r.data || []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [requestId, blockerId, refreshKey])

  useEffect(() => () => {
    audioRef.current?.pause()
    audioRef.current = null
  }, [requestId, blockerId])

  const resetAudio = () => {
    audioRef.current?.pause()
    audioRef.current = null
    setPlayingId(null)
    setActiveId(null)
    setProgress({ current: 0, duration: 0 })
  }

  const createAudio = (rec) => {
    const audio = new Audio(rec.downloadUrl)
    audio.preload = 'metadata'
    audio.ontimeupdate = () => setProgress({
      current: audio.currentTime,
      duration: isFinite(audio.duration) && audio.duration > 0 ? audio.duration : (rec.durationSeconds || 0),
    })
    audio.onloadedmetadata = () => setProgress(p => ({
      ...p,
      duration: isFinite(audio.duration) && audio.duration > 0 ? audio.duration : (rec.durationSeconds || 0),
    }))
    audio.onended = () => {
      setPlayingId(null)
      setProgress(p => ({ ...p, current: 0 }))
    }
    audio.onerror = () => {
      resetAudio()
      setPlayError({
        recId: rec.id,
        message: rec.downloadUrl
          ? 'This recording could not be played — the audio file may be missing or in an unsupported format.'
          : 'This recording has no audio file attached.',
      })
    }
    return audio
  }

  const togglePlay = (rec) => {
    setPlayError(null)
    // Pause if currently playing this recording (keep position for resume)
    if (playingId === rec.id && audioRef.current) {
      audioRef.current.pause()
      setPlayingId(null)
      return
    }
    // Resume if paused on this recording
    if (activeId === rec.id && audioRef.current) {
      audioRef.current.play().then(() => setPlayingId(rec.id)).catch(() => {
        resetAudio()
        setPlayError({ recId: rec.id, message: 'Playback was blocked by the browser. Please try again.' })
      })
      return
    }
    // Start a different recording
    audioRef.current?.pause()
    const audio = createAudio(rec)
    audioRef.current = audio
    setActiveId(rec.id)
    setProgress({ current: 0, duration: rec.durationSeconds || 0 })
    audio.play().then(() => setPlayingId(rec.id)).catch(() => {
      resetAudio()
      setPlayError({ recId: rec.id, message: 'Playback was blocked by the browser. Please try again.' })
    })
  }

  const handleSeek = (rec, targetTime) => {
    if (activeId !== rec.id || !audioRef.current) {
      audioRef.current?.pause()
      const audio = createAudio(rec)
      audioRef.current = audio
      setActiveId(rec.id)
      audio.onloadedmetadata = () => {
        if (isFinite(audio.duration) && audio.duration > 0) {
          audio.currentTime = Math.min(targetTime, audio.duration)
        }
      }
      setProgress({ current: targetTime, duration: rec.durationSeconds || 0 })
      return
    }
    audioRef.current.currentTime = targetTime
    setProgress(p => ({ ...p, current: targetTime }))
  }

  if (loading) return <div className="spinner" style={{ width: 18, height: 18 }}/>
  if (recordings.length === 0) return (
    <p style={{ color: 'var(--color-text-muted)', fontSize: '.85rem', fontStyle: 'italic' }}>No voice recordings yet</p>
  )

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '.5rem' }}>
      {recordings.map(rec => (
        <VoiceRecordingRow
          key={rec.id}
          rec={rec}
          isActive={activeId === rec.id}
          isPlaying={playingId === rec.id}
          progress={progress}
          playError={playError}
          onTogglePlay={togglePlay}
          onSeek={handleSeek}
        />
      ))}
    </div>
  )
}
