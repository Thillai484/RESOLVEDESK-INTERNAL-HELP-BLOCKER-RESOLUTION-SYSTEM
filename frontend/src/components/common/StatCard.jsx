export default function StatCard({ icon, label, value, color = '#2563EB', trend, loading }) {
  if (loading) return (
    <div className="stat-card">
      <div className="skeleton" style={{ height:14, width:'60%', marginBottom:8 }}/>
      <div className="skeleton" style={{ height:32, width:'40%' }}/>
    </div>
  )
  return (
    <div className="stat-card" style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between' }}>
      <div>
        <div className="stat-label">{label}</div>
        <div className="stat-value" style={{ marginTop:'.35rem' }}>{value?.toLocaleString() ?? 0}</div>
        {trend != null && (
          <div style={{ fontSize:'.72rem', color: trend >= 0 ? 'var(--color-success)' : 'var(--color-danger)', marginTop:'.25rem' }}>
            {trend >= 0 ? '▲' : '▼'} {Math.abs(trend)}% from last week
          </div>
        )}
      </div>
      {icon && (
        <div className="stat-icon" style={{ background: color + '18', color }}>
          {icon}
        </div>
      )}
    </div>
  )
}
