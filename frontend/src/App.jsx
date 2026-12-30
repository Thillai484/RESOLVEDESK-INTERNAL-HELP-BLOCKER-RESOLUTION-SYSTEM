import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { ThemeProvider }         from './context/ThemeContext'
import MainLayout      from './layouts/MainLayout'
import LoginPage       from './pages/auth/LoginPage'
import InvitePage      from './pages/auth/InvitePage'
import AdminRegisterPage from './pages/auth/AdminRegisterPage'
import DashboardPage   from './pages/dashboard/DashboardPage'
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
import NotFoundPage    from './pages/NotFoundPage'

function ProtectedRoute({ children, roles }) {
  const { isAuthenticated, loading, profile } = useAuth()
  if (loading) return <div style={{display:'flex',alignItems:'center',justifyContent:'center',height:'100vh'}}><div className="spinner"/></div>
  if (!isAuthenticated) return <Navigate to="/login" replace/>
  if (roles && !roles.includes(profile?.role)) return <Navigate to="/dashboard" replace/>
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
        <Route path="/dashboard"    element={<DashboardPage/>}/>
        {/* Operational routes — admin excluded */}
        <Route path="/requests"     element={<ProtectedRoute roles={['EMPLOYEE','SUPPORT_AGENT','MANAGER']}><RequestsPage/></ProtectedRoute>}/>
        <Route path="/requests/new" element={<ProtectedRoute roles={['EMPLOYEE']}><NewRequestPage/></ProtectedRoute>}/>
        <Route path="/requests/:id" element={<ProtectedRoute roles={['EMPLOYEE','SUPPORT_AGENT','MANAGER']}><RequestDetail/></ProtectedRoute>}/>
        <Route path="/blockers"     element={<ProtectedRoute roles={['EMPLOYEE','SUPPORT_AGENT','MANAGER']}><BlockersPage/></ProtectedRoute>}/>
        <Route path="/blockers/new" element={<ProtectedRoute roles={['EMPLOYEE']}><NewBlockerPage/></ProtectedRoute>}/>
        <Route path="/blockers/:id" element={<ProtectedRoute roles={['EMPLOYEE','SUPPORT_AGENT','MANAGER']}><BlockerDetail/></ProtectedRoute>}/>
        <Route path="/analytics"    element={<ProtectedRoute roles={['MANAGER','ADMIN']}><AnalyticsPage/></ProtectedRoute>}/>
        <Route path="/notifications" element={<NotificationsPage/>}/>
        <Route path="/profile"      element={<ProfilePage/>}/>
        <Route path="/admin/employees"   element={<ProtectedRoute roles={['ADMIN']}><EmployeesPage/></ProtectedRoute>}/>
        <Route path="/admin/departments" element={<ProtectedRoute roles={['ADMIN']}><DepartmentsPage/></ProtectedRoute>}/>
        <Route path="/admin/invitations" element={<ProtectedRoute roles={['ADMIN']}><InvitationsPage/></ProtectedRoute>}/>
        <Route path="/admin/company"     element={<ProtectedRoute roles={['ADMIN']}><CompanyProfilePage/></ProtectedRoute>}/>
        <Route path="/admin/settings"    element={<ProtectedRoute roles={['ADMIN']}><CompanySettingsPage/></ProtectedRoute>}/>
        <Route path="/admin/audit"       element={<ProtectedRoute roles={['ADMIN']}><AuditLogsPage/></ProtectedRoute>}/>
        <Route path="/admin/sla"         element={<ProtectedRoute roles={['ADMIN']}><SlaPoliciesPage/></ProtectedRoute>}/>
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
