import { useState, useRef, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { Bell, Search, Moon, Sun, LogOut, User, Menu, X, ChevronDown } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import { notificationsApi } from '../../services/api'
import styles from './Navbar.module.css'

export default function Navbar({ onMobileMenuToggle, mobileOpen }) {
  const { profile, logout } = useAuth()
  const { isDark, toggleTheme } = useTheme()
  const navigate = useNavigate()
  const location = useLocation()
  const [search, setSearch] = useState('')
  const [unread, setUnread] = useState(0)
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const dropRef = useRef(null)

  useEffect(() => {
    notificationsApi.unreadCount()
      .then(r => setUnread(r.data.count))
      .catch(() => {})
  }, [location.pathname])

  useEffect(() => {
    const handler = (e) => {
      if (dropRef.current && !dropRef.current.contains(e.target)) {
        setDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const handleSearch = (e) => {
    e.preventDefault()
    if (search.trim()) {
      navigate(`/requests?search=${encodeURIComponent(search.trim())}`)
      setSearch('')
    }
  }

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  return (
    <header className={styles.navbar}>
      {/* Mobile menu toggle */}
      <button className={styles.mobileToggle} onClick={onMobileMenuToggle}>
        {mobileOpen ? <X size={22}/> : <Menu size={22}/>}
      </button>

      {/* Search */}
      <form onSubmit={handleSearch} className={styles.searchForm}>
        <div className={styles.searchWrap}>
          <Search size={16} className={styles.searchIcon}/>
          <input
            type="text"
            placeholder="Search requests…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className={styles.searchInput}
          />
        </div>
      </form>

      <div className={styles.actions}>
        {/* Theme toggle */}
        <button className={styles.iconBtn} onClick={toggleTheme} aria-label="Toggle theme">
          {isDark ? <Sun size={18}/> : <Moon size={18}/>}
        </button>

        {/* Notifications */}
        <button className={styles.iconBtn} onClick={() => navigate('/notifications')}>
          <Bell size={18}/>
          {unread > 0 && <span className={styles.badge}>{unread > 99 ? '99+' : unread}</span>}
        </button>

        {/* Profile dropdown */}
        <div className={styles.profileWrap} ref={dropRef}>
          <button className={styles.profileBtn} onClick={() => setDropdownOpen(d => !d)}>
            {profile?.avatarUrl
              ? <img src={profile.avatarUrl} alt="" className={styles.avatar}/>
              : <div className={styles.avatarFallback}>{profile?.fullName?.[0] || 'U'}</div>
            }
            <span className={styles.profileName}>{profile?.fullName?.split(' ')[0]}</span>
            <ChevronDown size={14}/>
          </button>

          {dropdownOpen && (
            <div className={styles.dropdown}>
              <div className={styles.dropdownHeader}>
                <div className={styles.dropdownName}>{profile?.fullName}</div>
                <div className={styles.dropdownEmail}>{profile?.email}</div>
                <span className={styles.rolePill}>{profile?.role?.replace('_', ' ')}</span>
              </div>
              <hr className={styles.divider}/>
              <button className={styles.dropdownItem} onClick={() => { navigate('/profile'); setDropdownOpen(false) }}>
                <User size={15}/> My Profile
              </button>
              <button className={styles.dropdownItem + ' ' + styles.logout} onClick={handleLogout}>
                <LogOut size={15}/> Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
