import { useState, useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Sidebar from '../components/layout/Sidebar'
import Navbar  from '../components/layout/Navbar'
import { useAuth } from '../context/AuthContext'
import { initPushNotifications } from '../services/pushNotifications'
import styles  from './MainLayout.module.css'

export default function MainLayout() {
  const [collapsed,   setCollapsed]   = useState(false)
  const [mobileOpen,  setMobileOpen]  = useState(false)
  const { isAuthenticated } = useAuth()
  const location = useLocation()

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
        mobileOpen={mobileOpen}
        onMobileClose={() => setMobileOpen(false)}
      />

      <div
        className={styles.main}
        style={{ '--sl': collapsed ? '74px' : 'var(--sidebar-width)' }}
      >
        <Navbar
          onMobileMenuToggle={() => setMobileOpen(o => !o)}
          mobileOpen={mobileOpen}
        />
        <main className={styles.content}>
          <div key={location.pathname + location.search} className={styles.pageTransition}>
            <Outlet/>
          </div>
        </main>
      </div>
    </div>
  )
}
