import { useState, useRef, useEffect } from 'react'
import { Mic, Square, Trash2, Play, Pause, Upload, CheckCircle } from 'lucide-react'
import { uploadToStorage, fileApi } from '../../services/fileApi'

function getPreferredMimeType() {
  if (typeof MediaRecorder === 'undefined' || !MediaRecorder.isTypeSupported) return ''
  if (MediaRecorder.isTypeSupported('audio/webm')) return 'audio/webm'
  if (MediaRecorder.isTypeSupported('audio/ogg')) return 'audio/ogg'
  if (MediaRecorder.isTypeSupported('audio/mp4')) return 'audio/mp4'
  return ''
}

export default function VoiceRecorder({ requestId, blockerId, onSaved }) {
  const [state,    setState]    = useState('idle')   // idle | recording | preview | uploading | done
  const [duration, setDuration] = useState(0)
  const [audioUrl, setAudioUrl] = useState(null)
  const [blob,     setBlob]     = useState(null)
  const [playing,  setPlaying]  = useState(false)
  const [error,    setError]    = useState(null)

  const mediaRef    = useRef(null)
  const chunksRef   = useRef([])
  const timerRef    = useRef(null)
  const audioElRef  = useRef(null)

  useEffect(() => () => {
    clearInterval(timerRef.current)
    if (mediaRef.current) mediaRef.current.stream?.getTracks().forEach(t => t.stop())
  }, [])

  const startRecording = async () => {
    setError(null)
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setError('Voice recording is not supported in this browser.')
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
          setError('Recording was empty. Please try speaking again.')
          setState('idle')
          return
        }
        setBlob(b)
        setAudioUrl(URL.createObjectURL(b))
        setState('preview')
      }
      recorder.start(250)
      mediaRef.current = recorder
      setDuration(0)
      timerRef.current = setInterval(() => setDuration(d => d + 1), 1000)
      setState('recording')
    } catch (err) {
      setError('Microphone access denied. Please allow microphone access.')
    }
  }

  const stopRecording = () => {
    clearInterval(timerRef.current)
    mediaRef.current?.stop()
  }

  const discard = () => {
    if (audioElRef.current) audioElRef.current.pause()
    URL.revokeObjectURL(audioUrl)
    setAudioUrl(null); setBlob(null); setDuration(0); setPlaying(false); setState('idle')
  }

  const togglePlay = () => {
    if (!audioElRef.current) return
    if (playing) { audioElRef.current.pause(); setPlaying(false) }
    else         { audioElRef.current.play();  setPlaying(true)  }
  }

  const save = async () => {
    if (!blob) return
    setError(null)
    setState('uploading')
    try {
      const type = (blob.type || 'audio/webm').split(';')[0]
      const ext = type.includes('ogg') ? 'ogg' : type.includes('mp4') ? 'm4a' : 'webm'
      const file = new File([blob], `voice_${Date.now()}.${ext}`, { type })
      const folder = blockerId
        ? `blockers/${blockerId}/voice`
        : requestId
          ? `requests/${requestId}/voice`
          : 'voice'
      const { storagePath, downloadUrl } = await uploadToStorage(
        file,
        folder,
        null
      )
      await fileApi.saveVoice({
        requestId: requestId || null,
        blockerId: blockerId || null,
        storagePath,
        downloadUrl,
        durationSeconds: Math.max(1, duration),
      })
      if (audioUrl) URL.revokeObjectURL(audioUrl)
      setAudioUrl(null); setBlob(null); setPlaying(false)
      setState('done')
      if (onSaved) onSaved()
    } catch (err) {
      setError('Upload failed: ' + (err.response?.data?.message || err.message))
      setState('preview')
    }
  }

  const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '.65rem' }}>
      {error && (
        <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', color: '#DC2626', borderRadius: 'var(--radius-sm)', padding: '.6rem .85rem', fontSize: '.83rem' }}>
          {error}
        </div>
      )}

      {state === 'idle' && (
        <button className="btn btn-secondary" onClick={startRecording} style={{ alignSelf: 'flex-start' }}>
          <Mic size={15}/> Record Voice Message
        </button>
      )}

      {state === 'recording' && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ width: 10, height: 10, borderRadius: '50%', background: 'var(--color-danger)', animation: 'pulse 1s infinite' }}/>
          <span style={{ fontWeight: 600, fontSize: '.9rem', color: 'var(--color-danger)' }}>Recording {fmt(duration)}</span>
          <button className="btn btn-danger" onClick={stopRecording}>
            <Square size={14}/> Stop
          </button>
        </div>
      )}

      {state === 'preview' && audioUrl && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '.75rem', padding: '.75rem 1rem', borderRadius: 'var(--radius-sm)', background: 'var(--color-surface-2)', border: '1px solid var(--color-border)' }}>
          <audio ref={audioElRef} src={audioUrl} onEnded={() => setPlaying(false)} style={{ display: 'none' }}/>
          <button className="btn btn-ghost" onClick={togglePlay} style={{ padding: '.35rem .5rem' }}>
            {playing ? <Pause size={16}/> : <Play size={16}/>}
          </button>
          <span style={{ fontSize: '.85rem', color: 'var(--color-text-muted)' }}>{fmt(duration)}</span>
          <div style={{ display: 'flex', gap: '.5rem', marginLeft: 'auto' }}>
            <button className="btn btn-ghost" onClick={discard} style={{ padding: '.3rem .5rem', color: 'var(--color-danger)' }}>
              <Trash2 size={14}/>
            </button>
            <button className="btn btn-primary" onClick={save} style={{ padding: '.35rem .8rem', fontSize: '.82rem' }}>
              <Upload size={13}/> Save Recording
            </button>
          </div>
        </div>
      )}

      {state === 'uploading' && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '.65rem', color: 'var(--color-text-muted)', fontSize: '.875rem' }}>
          <div className="spinner" style={{ width: 16, height: 16 }}/> Uploading…
        </div>
      )}

      {state === 'done' && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '.5rem', color: 'var(--color-success)', fontSize: '.875rem' }}>
          <CheckCircle size={16}/> Voice message saved
          <button className="btn btn-ghost" onClick={() => setState('idle')} style={{ marginLeft: '.5rem', padding: '.2rem .5rem', fontSize: '.8rem' }}>
            Record another
          </button>
        </div>
      )}
    </div>
  )
}
