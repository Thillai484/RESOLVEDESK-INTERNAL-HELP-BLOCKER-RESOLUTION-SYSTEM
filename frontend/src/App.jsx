import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { ThemeProvider }         from './context/ThemeContext'
import MainLayout      from './layouts/MainLayout'
import LoginPage       from './pages/auth/LoginPage'
import InvitePage      from './pages/auth/InvitePage'
import AdminRegisterPage from './pages/auth/AdminRegisterPage'
import DashboardPage   from './pages/dashboard/DashboardPage'
import RoleDashboard   from './pages/dashboard/RoleDashboard'
import AccessDeniedPage from './pages/AccessDeniedPage'
import RequestsPage    from './pages/requests/RequestsPage'
import RequestDetail   from './pages/requests/RequestDetail'
import NewRequestPage  from './pages/requests/NewRequestPage'
import BlockersPage    from './pages/blockers/BlockersPage'
import BlockerDetail   from './pages/blockers/BlockerDetail'
import NewBlockerPage  from './pages/blockers/NewBlockerPage'
import AnalyticsPage   from './pages/analytics/AnalyticsPage'
import NotificationsPage from './pages/NotificationsPage'
import ProfilePage     from './pages/ProfilePage'
import EmployeesPage   from './pages/admin/EmployeesPage'
import DepartmentsPage from './pages/admin/DepartmentsPage'
import InvitationsPage from './pages/admin/InvitationsPage'
import AuditLogsPage   from './pages/admin/AuditLogsPage'
import SlaPoliciesPage from './pages/admin/SlaPoliciesPage'
import CompanyProfilePage from './pages/admin/CompanyProfilePage'
import CompanySettingsPage from './pages/admin/CompanySettingsPage'
import ManagerDepartmentPage from './pages/manager/ManagerDepartmentPage'
import ManagerTeamPage       from './pages/manager/ManagerTeamPage'
import ManagerSlaPage        from './pages/manager/ManagerSlaPage'
import ManagerReportsPage    from './pages/manager/ManagerReportsPage'
import AgentSlaPage          from './pages/agent/AgentSlaPage'
import AgentPerformancePage  from './pages/agent/AgentPerformancePage'
import NotFoundPage    from './pages/NotFoundPage'

const ALL_ROLES = ['ADMIN','EMPLOYEE','SUPPORT_AGENT','MANAGER']
const OPERATIONAL = ['EMPLOYEE','SUPPORT_AGENT','MANAGER','ADMIN']

function ProtectedRoute({ children, roles }) {
  const { isAuthenticated, loading, profile } = useAuth()
  if (loading) return <div style={{display:'flex',alignItems:'center',justifyContent:'center',height:'100vh'}}><div className="spinner"/></div>
  if (!isAuthenticated) return <Navigate to="/login" replace/>
  if (roles && !roles.includes(profile?.role)) return <AccessDeniedPage/>
  return children
}

function AppRoutes() {
  const { isAuthenticated, loading } = useAuth()
  if (loading) return <div style={{display:'flex',alignItems:'center',justifyContent:'center',height:'100vh'}}><div className="spinner"/></div>

  return (
    <Routes>
      {/* Public */}
      <Route path="/login"  element={!isAuthenticated ? <LoginPage/>  : <Navigate to="/dashboard" replace/>}/>
      <Route path="/invite" element={<InvitePage/>}/>
      <Route path="/register/admin" element={!isAuthenticated ? <AdminRegisterPage/> : <Navigate to="/dashboard" replace/>}/>

      {/* Protected */}
      <Route element={<ProtectedRoute><MainLayout/></ProtectedRoute>}>
        <Route index element={<Navigate to="/dashboard" replace/>}/>
        <Route path="/dashboard" element={<DashboardPage/>}/>

        {/* Role dashboards */}
        <Route path="/admin/dashboard"      element={<ProtectedRoute roles={['ADMIN']}><RoleDashboard/></ProtectedRoute>}/>
        <Route path="/manager/dashboard"    element={<ProtectedRoute roles={['MANAGER']}><RoleDashboard/></ProtectedRoute>}/>
        <Route path="/agent/dashboard"      element={<ProtectedRoute roles={['SUPPORT_AGENT']}><RoleDashboard/></ProtectedRoute>}/>
        <Route path="/employee/dashboard"   element={<ProtectedRoute roles={['EMPLOYEE']}><RoleDashboard/></ProtectedRoute>}/>

        {/* Requests — all roles can view within their scope; only employees create */}
        <Route path="/requests"     element={<ProtectedRoute roles={OPERATIONAL}><RequestsPage/></ProtectedRoute>}/>
        <Route path="/requests/new" element={<ProtectedRoute roles={['EMPLOYEE']}><NewRequestPage/></ProtectedRoute>}/>
        <Route path="/requests/:id" element={<ProtectedRoute roles={OPERATIONAL}><RequestDetail/></ProtectedRoute>}/>

        {/* Blockers — employees create/report; all roles monitor */}
        <Route path="/blockers"     element={<ProtectedRoute roles={OPERATIONAL}><BlockersPage/></ProtectedRoute>}/>
        <Route path="/blockers/new" element={<ProtectedRoute roles={['EMPLOYEE']}><NewBlockerPage/></ProtectedRoute>}/>
        <Route path="/blockers/:id" element={<ProtectedRoute roles={OPERATIONAL}><BlockerDetail/></ProtectedRoute>}/>

        <Route path="/analytics"    element={<ProtectedRoute roles={['MANAGER','ADMIN']}><AnalyticsPage/></ProtectedRoute>}/>
        <Route path="/notifications" element={<NotificationsPage/>}/>
        <Route path="/profile"      element={<ProfilePage/>}/>

        {/* Admin workspace */}
        <Route path="/admin/company"      element={<ProtectedRoute roles={['ADMIN']}><CompanyProfilePage/></ProtectedRoute>}/>
        <Route path="/admin/departments"  element={<ProtectedRoute roles={['ADMIN']}><DepartmentsPage/></ProtectedRoute>}/>
        <Route path="/admin/employees"    element={<ProtectedRoute roles={['ADMIN']}><EmployeesPage/></ProtectedRoute>}/>
        <Route path="/admin/invitations"  element={<ProtectedRoute roles={['ADMIN']}><InvitationsPage/></ProtectedRoute>}/>
        <Route path="/admin/sla"          element={<ProtectedRoute roles={['ADMIN']}><SlaPoliciesPage/></ProtectedRoute>}/>
        <Route path="/admin/audit"        element={<ProtectedRoute roles={['ADMIN']}><AuditLogsPage/></ProtectedRoute>}/>
        <Route path="/admin/settings"     element={<ProtectedRoute roles={['ADMIN']}><CompanySettingsPage/></ProtectedRoute>}/>

        {/* Manager workspace */}
        <Route path="/manager/department" element={<ProtectedRoute roles={['MANAGER']}><ManagerDepartmentPage/></ProtectedRoute>}/>
        <Route path="/manager/team"       element={<ProtectedRoute roles={['MANAGER']}><ManagerTeamPage/></ProtectedRoute>}/>
        <Route path="/manager/sla"        element={<ProtectedRoute roles={['MANAGER']}><ManagerSlaPage/></ProtectedRoute>}/>
        <Route path="/manager/reports"    element={<ProtectedRoute roles={['MANAGER']}><ManagerReportsPage/></ProtectedRoute>}/>

        {/* Agent workspace */}
        <Route path="/agent/sla"          element={<ProtectedRoute roles={['SUPPORT_AGENT']}><AgentSlaPage/></ProtectedRoute>}/>
        <Route path="/agent/performance"  element={<ProtectedRoute roles={['SUPPORT_AGENT']}><AgentPerformancePage/></ProtectedRoute>}/>
      </Route>

      <Route path="*" element={<NotFoundPage/>}/>
    </Routes>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <AppRoutes/>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  )
}
