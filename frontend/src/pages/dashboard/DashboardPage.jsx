import { useAuth } from '../../context/AuthContext'
import AdminDashboard    from './AdminDashboard'
import ManagerDashboard  from './ManagerDashboard'
import AgentDashboard    from './AgentDashboard'
import EmployeeDashboard from './EmployeeDashboard'

/** Single /dashboard route — renders the dashboard for the user's backend-assigned role. */
export default function DashboardPage() {
  const { role } = useAuth()
  switch (role) {
    case 'ADMIN':         return <AdminDashboard/>
    case 'MANAGER':       return <ManagerDashboard/>
    case 'SUPPORT_AGENT': return <AgentDashboard/>
    default:              return <EmployeeDashboard/>
  }
}
