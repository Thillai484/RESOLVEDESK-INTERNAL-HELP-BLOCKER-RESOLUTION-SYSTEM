import { NavLink, useLocation } from 'react-router-dom'
import {
  LayoutDashboard, Ticket, AlertTriangle, Bell, Users,
  Building2, BarChart3, Settings, Shield, ChevronLeft,
  ChevronRight, FileText, Clock, ClipboardList, Gauge,
  TrendingUp, UserCheck, FolderKanban, FileBarChart, Lock,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import styles from './Sidebar.module.css'

const NAV_ITEMS = {
  ADMIN: [
    { to: '/admin/dashboard',      icon: LayoutDashboard, label: 'Dashboard'            },
    { to: '/admin/company',        icon: Building2,       label: 'Company Profile'      },
    { to: '/admin/departments',    icon: FolderKanban,    label: 'Department Management'},
    { to: '/admin/employees',      icon: Users,           label: 'Employee Management' },
    { to: '/admin/invitations',    icon: FileText,        label: 'Invitations'          },
    { to: '/requests',             icon: Ticket,          label: 'All Requests'         },
    { to: '/admin/sla',            icon: Clock,           label: 'SLA Management'       },
    { to: '/analytics',            icon: BarChart3,       label: 'Analytics & Reports'  },
    { to: '/admin/audit',          icon: Lock,            label: 'Security & Audit Logs'},
    { to: '/admin/settings',       icon: Settings,        label: 'Company Settings'     },
    { to: '/profile',              icon: Shield,          label: 'My Profile'           },
    { to: '/notifications',        icon: Bell,            label: 'Notifications'        },
  ],
  MANAGER: [
    { to: '/manager/dashboard',    icon: LayoutDashboard, label: 'Dashboard'            },
    { to: '/manager/department',   icon: Building2,       label: 'Department Overview'  },
    { to: '/manager/team',         icon: Users,           label: 'Team Members'         },
    { to: '/requests',             icon: Ticket,          label: 'Department Requests'  },
    { to: '/blockers',             icon: AlertTriangle,   label: 'Blocker Monitoring'   },
    { to: '/manager/sla',          icon: Clock,           label: 'SLA Monitoring'       },
    { to: '/analytics',            icon: BarChart3,       label: 'Department Analytics' },
    { to: '/manager/reports',      icon: FileBarChart,    label: 'Reports'              },
    { to: '/notifications',        icon: Bell,            label: 'Notifications'        },
    { to: '/profile',              icon: Shield,          label: 'My Profile'           },
  ],
  SUPPORT_AGENT: [
    { to: '/agent/dashboard',      icon: LayoutDashboard, label: 'Dashboard'            },
    { to: '/requests?view=mine',   icon: ClipboardList,   label: 'My Assigned Requests' },
    { to: '/requests?status=IN_PROGRESS&view=mine', icon: TrendingUp, label: 'In Progress'   },
    { to: '/requests?status=NEW',  icon: Ticket,          label: 'Pending Requests'     },
    { to: '/requests?status=WAITING_FOR_EMPLOYEE&view=mine', icon: Clock, label: 'Waiting for Employee'},
    { to: '/requests?status=RESOLVED&view=mine', icon: UserCheck, label: 'Resolved Requests' },
    { to: '/agent/sla',            icon: Gauge,           label: 'SLA Tracking'         },
    { to: '/requests?priority=CRITICAL', icon: AlertTriangle, label: 'Escalations'      },
    { to: '/agent/performance',    icon: BarChart3,       label: 'My Performance'       },
    { to: '/notifications',        icon: Bell,            label: 'Notifications'        },
    { to: '/profile',              icon: Shield,          label: 'My Profile'           },
  ],
  EMPLOYEE: [
    { to: '/employee/dashboard',   icon: LayoutDashboard, label: 'Dashboard'            },
    { to: '/requests/new',         icon: FileText,        label: 'Create Request'       },
    { to: '/requests',             icon: Ticket,          label: 'My Requests'          },
    { to: '/blockers',             icon: AlertTriangle,   label: 'My Blockers'          },
    { to: '/requests?history=1',   icon: Clock,           label: 'Request History'      },
    { to: '/notifications',        icon: Bell,            label: 'Notifications'        },
    { to: '/profile',              icon: Shield,          label: 'My Profile'           },
  ],
}

/** Exact pathname + query-param match so sibling items never co-highlight. */
function itemActive(location, to) {
  const [path, query] = to.split('?')
  if (location.pathname !== path) return false
  const itemParams = query ? Object.fromEntries(new URLSearchParams(query)) : {}
  const locParams  = Object.fromEntries(new URLSearchParams(location.search))
  const keys = new Set([...Object.keys(itemParams), ...Object.keys(locParams)])
  for (const k of keys) {
    if (itemParams[k] !== locParams[k]) return false
  }
  return true
}

export default function Sidebar({ collapsed, onToggle }) {
  const { profile } = useAuth()
  const location = useLocation()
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
            className={`${styles.navItem} ${itemActive(location, to) ? styles.active : ''}`}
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
