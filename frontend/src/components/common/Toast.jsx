import { CheckCircle, XCircle, AlertTriangle, Info, X } from 'lucide-react'

const icons = {
  success: <CheckCircle size={18} color="#10B981"/>,
  error:   <XCircle    size={18} color="#EF4444"/>,
  warning: <AlertTriangle size={18} color="#F59E0B"/>,
  info:    <Info       size={18} color="#3B82F6"/>,
}

export default function ToastContainer({ toasts, onRemove }) {
  return (
    <div className="toast-container">
      {toasts.map(t => (
        <div key={t.id} className={`toast ${t.type}`}>
          {icons[t.type] || icons.info}
          <span style={{ flex:1, fontSize:'.875rem' }}>{t.message}</span>
          {onRemove && (
            <button onClick={() => onRemove(t.id)} style={{ background:'none', border:'none', color:'var(--color-text-muted)', cursor:'pointer', padding:0 }}>
              <X size={14}/>
            </button>
          )}
        </div>
      ))}
    </div>
  )
}
