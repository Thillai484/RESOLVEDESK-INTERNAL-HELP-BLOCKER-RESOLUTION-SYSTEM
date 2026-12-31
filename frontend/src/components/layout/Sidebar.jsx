import { Link, useLocation } from 'react-router-dom'
import {
  LayoutDashboard, Ticket, AlertTriangle, Bell, Users,
  Building2, BarChart3, Settings, Shield, ChevronLeft,
  ChevronRight, FileText, Clock, ClipboardList, Gauge,
  TrendingUp, UserCheck, FolderKanban, FileBarChart, Lock,
  Moon, Sun,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import styles from './Sidebar.module.css'

const ROLE_META = {
  ADMIN:         'System Administrator',
  MANAGER:       'Manager Workspace',
  SUPPORT_AGENT: 'Support Workspace',
  EMPLOYEE:      'Employee Portal',
}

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
    { to: '/requests?statuses=RESOLVED,CLOSED&view=mine', icon: UserCheck, label: 'Resolved Requests' },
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
    { to: '/blockers/new',         icon: AlertTriangle,   label: 'Report Blocker'       },
    { to: '/blockers',             icon: ClipboardList,   label: 'My Blockers'          },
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

export default function Sidebar({ collapsed, onToggle, mobileOpen, onMobileClose }) {
  const { profile } = useAuth()
  const location = useLocation()
  const { theme, toggleTheme } = useTheme()
  const items = NAV_ITEMS[profile?.role] || []
  const roleSubtitle = ROLE_META[profile?.role] || 'Workspace'

  return (
    <aside className={`${styles.sidebar} ${collapsed ? styles.collapsed : ''} ${mobileOpen ? styles.mobileOpen : ''}`}>
      {/* Brand Header */}
      <div className={styles.brand}>
        <div className={styles.logo}>
          <div className={styles.logoIcon}>R</div>
          {!collapsed && (
            <div className={styles.brandText}>
              <span className={styles.logoText}>ResolveDesk</span>
              <span className={styles.logoSub}>{roleSubtitle}</span>
            </div>
          )}
        </div>
      </div>

      {/* Navigation */}
      <nav className={styles.nav} aria-label="Primary navigation">
        {items.map(({ to, icon: Icon, label }) => {
          const active = itemActive(location, to)
          return (
            <Link
              key={to}
              to={to}
              onClick={onMobileClose}
              aria-current={active ? 'page' : undefined}
              className={`${styles.navItem} ${active ? styles.active : ''}`}
              title={collapsed ? label : undefined}
            >
              <span className={styles.iconWrap}>
                <Icon size={18} strokeWidth={active ? 2.2 : 1.85} />
              </span>
              {!collapsed && <span className={styles.navLabel}>{label}</span>}
            </Link>
          )
        })}
      </nav>

      {/* Bottom controls */}
      <div className={styles.footerControls}>
        <button
          className={styles.themeToggle}
          onClick={toggleTheme}
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          <span className={styles.iconWrap}>
            {theme === 'dark' ? <Sun size={17}/> : <Moon size={17}/>}
          </span>
          {!collapsed && <span>{theme === 'dark' ? 'Warm Ivory' : 'Midnight Mode'}</span>}
        </button>

        <button
          className={styles.toggle}
          onClick={onToggle}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronRight size={16}/> : <ChevronLeft size={16}/>}
        </button>
      </div>
    </aside>
  )
}
