import { useEffect, useState } from 'react'
import { notificationsApi } from '../services/api'
import { Bell, CheckCheck } from 'lucide-react'
import { timeAgo } from '../utils/formatters'
import Pagination from '../components/common/Pagination'

export default function NotificationsPage() {
  const [items,   setItems]   = useState([])
  const [page,    setPage]    = useState(0)
  const [total,   setTotal]   = useState(0)
  const [loading, setLoading] = useState(true)

  const load = (p = 0) => {
    setLoading(true)
    notificationsApi.list({ page: p, size: 20 })
      .then(r => { setItems(r.data.content); setTotal(r.data.totalElements) })
      .finally(() => setLoading(false))
  }

  useEffect(() => { load(0) }, [])

  const markAll = async () => {
    await notificationsApi.markAllRead()
    load(page)
  }

  const markOne = async (id) => {
    await notificationsApi.markRead(id)
    setItems(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n))
  }

  return (
    <div className="page-container" style={{ maxWidth:720 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Notifications</h1>
          <p className="page-subtitle">{total} notification{total !== 1 ? 's' : ''}</p>
        </div>
        <button className="btn btn-secondary" onClick={markAll}>
          <CheckCheck size={16}/> Mark all read
        </button>
      </div>

      {loading ? (
        <div style={{ display:'flex', justifyContent:'center', padding:'3rem' }}><div className="spinner" style={{ width:28, height:28 }}/></div>
      ) : items.length === 0 ? (
        <div className="empty-state">
          <Bell size={48}/>
          <p>No notifications</p>
        </div>
      ) : (
        <div className="card" style={{ padding:0, overflow:'hidden' }}>
          {items.map((n, i) => (
            <div
              key={n.id}
              onClick={() => !n.isRead && markOne(n.id)}
              style={{
                padding:'1rem 1.25rem',
                borderBottom: i < items.length - 1 ? '1px solid var(--color-border)' : 'none',
                background: n.isRead ? 'transparent' : 'var(--color-primary-light)',
                cursor: n.isRead ? 'default' : 'pointer',
                display:'flex', gap:'1rem', alignItems:'flex-start',
              }}
            >
              <div style={{ width:36, height:36, borderRadius:'50%', background:'var(--color-primary)', color:'#fff', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                <Bell size={16}/>
              </div>
              <div style={{ flex:1 }}>
                <div style={{ fontWeight: n.isRead ? 400 : 600, fontSize:'.9rem' }}>{n.title}</div>
                {n.message && <div style={{ color:'var(--color-text-muted)', fontSize:'.82rem', marginTop:'.2rem' }}>{n.message}</div>}
                <div style={{ color:'var(--color-text-light)', fontSize:'.75rem', marginTop:'.35rem' }}>{timeAgo(n.createdAt)}</div>
              </div>
              {!n.isRead && <div style={{ width:8, height:8, borderRadius:'50%', background:'var(--color-primary)', marginTop:4, flexShrink:0 }}/>}
            </div>
          ))}
          <div style={{ padding:'.75rem' }}>
            <Pagination page={page} totalPages={Math.ceil(total/20)} onPage={p => { setPage(p); load(p) }}/>
          </div>
        </div>
      )}
    </div>
  )
}
