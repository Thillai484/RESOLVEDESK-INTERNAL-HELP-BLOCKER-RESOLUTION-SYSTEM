import { useEffect, useState } from 'react'
import { dashboardApi, requestsApi } from '../../services/api'

export function greeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

/** Role-scoped stats (server decides scope) + recent visible requests. */
export function useDashboard() {
  const [stats, setStats] = useState(null)
  const [recent, setRecent] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      dashboardApi.getStats().catch(() => ({ data: null })),
      requestsApi.list({ page: 0, size: 6 }).catch(() => ({ data: { content: [] } })),
    ]).then(([s, r]) => {
      setStats(s.data)
      setRecent(r.data?.content || r.data || [])
    }).finally(() => setLoading(false))
  }, [])

  return { stats, recent, loading }
}
