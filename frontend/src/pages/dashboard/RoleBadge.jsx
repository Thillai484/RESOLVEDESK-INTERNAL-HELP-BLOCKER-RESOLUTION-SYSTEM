import { useAuth } from '../../context/AuthContext'

const LABELS = {
  ADMIN: 'System Administrator',
  MANAGER: 'Manager',
  SUPPORT_AGENT: 'Support Agent',
  EMPLOYEE: 'Employee',
}

/** Shows the role assigned by the backend — never user-selectable. */
export default function RoleBadge() {
  const { profile } = useAuth()
  if (!profile?.role) return null
  return (
    <span className="pill pill-assigned" style={{ fontSize:'.75rem' }}>
      {LABELS[profile.role] || profile.role}
    </span>
  )
}
