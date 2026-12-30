import { NavLink, useLocation } from 'react-router-dom'
import {
  LayoutDashboard, Ticket, AlertTriangle, Bell, Users,
  Building2, BarChart3, Settings, Shield, ChevronLeft,
  ChevronRight, FileText, Clock,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import styles from './Sidebar.module.css'

const NAV_ITEMS = {
  EMPLOYEE: [
    { to: '/dashboard',     icon: LayoutDashboard, label: 'Dashboard'    },
    { to: '/requests',      icon: Ticket,          label: 'My Requests'  },
    { to: '/blockers',      icon: AlertTriangle,   label: 'Blockers'     },
    { to: '/notifications', icon: Bell,            label: 'Notifications'},
  ],
  SUPPORT_AGENT: [
    { to: '/dashboard',     icon: LayoutDashboard, label: 'Dashboard'    },
    { to: '/requests',      icon: Ticket,          label: 'Requests'     },
    { to: '/blockers',      icon: AlertTriangle,   label: 'Blockers'     },
    { to: '/notifications', icon: Bell,            label: 'Notifications'},
  ],
  MANAGER: [
    { to: '/dashboard',     icon: LayoutDashboard, label: 'Dashboard'    },
    { to: '/requests',      icon: Ticket,          label: 'Requests'     },
    { to: '/blockers',      icon: AlertTriangle,   label: 'Blockers'     },
    { to: '/analytics',     icon: BarChart3,       label: 'Analytics'    },
    { to: '/notifications', icon: Bell,            label: 'Notifications'},
  ],
  ADMIN: [
    { to: '/dashboard',     icon: LayoutDashboard, label: 'Dashboard'    },
    { to: '/requests',      icon: Ticket,          label: 'Requests'     },
    { to: '/blockers',      icon: AlertTriangle,   label: 'Blockers'     },
    { to: '/admin/employees',   icon: Users,       label: 'Employees'    },
    { to: '/admin/departments', icon: Building2,   label: 'Departments'  },
    { to: '/admin/invitations', icon: FileText,    label: 'Invitations'  },
    { to: '/analytics',     icon: BarChart3,       label: 'Analytics'    },
    { to: '/admin/audit',   icon: Shield,          label: 'Audit Logs'   },
    { to: '/admin/sla',     icon: Clock,           label: 'SLA Policies' },
    { to: '/notifications', icon: Bell,            label: 'Notifications'},
  ],
}

export default function Sidebar({ collapsed, onToggle }) {
  const { profile } = useAuth()
  const items = NAV_ITEMS[profile?.role] || []

  return (
    <aside className={`${styles.sidebar} ${collapsed ? styles.collapsed : ''}`}>
      {/* Logo */}
      <div className={styles.brand}>
        {!collapsed && (
          <div className={styles.logo}>
            <div className={styles.logoIcon}>R</div>
            <span className={styles.logoText}>ResolveDesk</span>
          </div>
        )}
        {collapsed && <div className={styles.logoIconOnly}>R</div>}
      </div>

      {/* Nav */}
      <nav className={styles.nav}>
        {items.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `${styles.navItem} ${isActive ? styles.active : ''}`
            }
            title={collapsed ? label : undefined}
          >
            <Icon size={20} />
            {!collapsed && <span>{label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* Toggle */}
      <button className={styles.toggle} onClick={onToggle} aria-label="Toggle sidebar">
        {collapsed ? <ChevronRight size={16}/> : <ChevronLeft size={16}/>}
      </button>
    </aside>
  )
}
