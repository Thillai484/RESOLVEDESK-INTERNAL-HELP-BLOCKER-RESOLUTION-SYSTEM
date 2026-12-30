import { useEffect, useState } from 'react'
import { Clock, AlertTriangle, CheckCircle } from 'lucide-react'
import { slaApi } from '../../services/slaApi'

const CONFIG = {
  ON_TRACK:            { label: 'On Track',           color: '#10B981', bg: '#D1FAE5', Icon: CheckCircle  },
  APPROACHING_DEADLINE:{ label: 'Approaching Deadline',color: '#F59E0B', bg: '#FEF3C7', Icon: Clock        },
  BREACHED:            { label: 'SLA Breached',        color: '#EF4444', bg: '#FEE2E2', Icon: AlertTriangle },
}

export default function SlaIndicator({ requestId, dueDate, compact = false }) {
  const [sla,     setSla]     = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!requestId) { setLoading(false); return }
    slaApi.getRequestSla(requestId)
      .then(r => setSla(r.data))
      .catch(() => setSla(null))
      .finally(() => setLoading(false))
  }, [requestId])

  if (loading) return <span className="skeleton" style={{ width: 90, height: 22, display:'inline-block' }}/>
  if (!sla)    return null

  const cfg = CONFIG[sla.status] || CONFIG.ON_TRACK
  const { Icon } = cfg

  if (compact) {
    return (
      <span style={{
        display: 'inline-flex', alignItems: 'center', gap: 4,
        padding: '2px 8px', borderRadius: 999,
        background: cfg.bg, color: cfg.color,
        fontSize: '.72rem', fontWeight: 600,
      }}>
        <Icon size={11}/>{cfg.label}
      </span>
    )
  }

  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: '.75rem',
      padding: '.75rem 1rem', borderRadius: 'var(--radius-sm)',
      background: cfg.bg, border: `1px solid ${cfg.color}22`,
    }}>
      <Icon size={18} color={cfg.color}/>
      <div>
        <div style={{ fontWeight: 600, fontSize: '.875rem', color: cfg.color }}>{cfg.label}</div>
        {sla.hoursRemaining != null && (
          <div style={{ fontSize: '.78rem', color: 'var(--color-text-muted)', marginTop: 2 }}>
            {sla.isBreached
              ? `Exceeded by ${Math.abs(sla.hoursRemaining)}h`
              : `${sla.hoursRemaining}h ${sla.minutesRemaining % 60}m remaining`}
          </div>
        )}
      </div>
    </div>
  )
}
