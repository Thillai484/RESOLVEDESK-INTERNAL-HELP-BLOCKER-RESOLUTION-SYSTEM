import { Navigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

const ROLE_HOME = {
  ADMIN:         '/admin/dashboard',
  MANAGER:       '/manager/dashboard',
  SUPPORT_AGENT: '/agent/dashboard',
  EMPLOYEE:      '/employee/dashboard',
}

/** /dashboard → redirects to the caller's role-specific dashboard. */
export default function DashboardPage() {
  const { role } = useAuth()
  return <Navigate to={ROLE_HOME[role] || '/employee/dashboard'} replace/>
}

export { ROLE_HOME }
