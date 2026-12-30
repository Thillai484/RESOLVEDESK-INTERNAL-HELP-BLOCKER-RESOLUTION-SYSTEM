import { useState, useEffect } from 'react'
import { Outlet } from 'react-router-dom'
import Sidebar from '../components/layout/Sidebar'
import Navbar  from '../components/layout/Navbar'
import { useAuth } from '../context/AuthContext'
import { initPushNotifications } from '../services/pushNotifications'
import styles  from './MainLayout.module.css'

export default function MainLayout() {
  const [collapsed,   setCollapsed]   = useState(false)
  const [mobileOpen,  setMobileOpen]  = useState(false)
  const { isAuthenticated } = useAuth()

  useEffect(() => {
    if (isAuthenticated) initPushNotifications()
  }, [isAuthenticated])

  return (
    <div className={styles.layout}>
      {/* Mobile overlay */}
      {mobileOpen && (
        <div className={styles.mobileOverlay} onClick={() => setMobileOpen(false)}/>
      )}

      <Sidebar
        collapsed={collapsed}
        onToggle={() => setCollapsed(c => !c)}
      />

      <div
        className={styles.main}
        style={{ '--sl': collapsed ? '68px' : 'var(--sidebar-width)' }}
      >
        <Navbar
          onMobileMenuToggle={() => setMobileOpen(o => !o)}
          mobileOpen={mobileOpen}
        />
        <main className={styles.content}>
          <Outlet/>
        </main>
      </div>
    </div>
  )
}
