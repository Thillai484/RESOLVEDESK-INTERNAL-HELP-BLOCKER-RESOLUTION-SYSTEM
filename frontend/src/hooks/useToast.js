import { useState, useCallback } from 'react'

export function useToast() {
  const [toasts, setToasts] = useState([])

  const show = useCallback((message, type = 'success', duration = 3500) => {
    const id = Date.now()
    setToasts(t => [...t, { id, message, type }])
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), duration)
  }, [])

  const success = (msg)  => show(msg, 'success')
  const error   = (msg)  => show(msg, 'error')
  const warning = (msg)  => show(msg, 'warning')

  return { toasts, show, success, error, warning }
}
