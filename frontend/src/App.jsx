import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from './layouts/AppLayout'
import { LoadingScreen } from './components/ui'
import { PermissionGate, PublicOnly, RegistrationRoute, RequireAuth } from './components/RouteGuards'

const AgendamentosPage = lazy(() => import('./pages/AgendamentosPage'))
const CadastrosPage = lazy(() => import('./pages/CadastrosPage'))
const ClinicaPage = lazy(() => import('./pages/ClinicaPage'))
const DashboardPage = lazy(() => import('./pages/DashboardPage'))
const LaudosPage = lazy(() => import('./pages/LaudosPage'))
const LoginPage = lazy(() => import('./pages/LoginPage'))
const PacientesPage = lazy(() => import('./pages/PacientesPage'))
const RegistrarClinicaPage = lazy(() => import('./pages/RegistrarClinicaPage'))
const SaaSPage = lazy(() => import('./pages/SaaSPage'))

export default function App() {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <Routes>
        <Route path="/login" element={<PublicOnly><LoginPage /></PublicOnly>} />
        <Route path="/cadastrar-clinica" element={<RegistrationRoute><RegistrarClinicaPage /></RegistrationRoute>} />
        <Route element={<RequireAuth><AppLayout /></RequireAuth>}>
          <Route index element={<DashboardPage />} />
          <Route path="agendamentos" element={<PermissionGate permission="agendamentos.ler"><AgendamentosPage /></PermissionGate>} />
          <Route path="pacientes" element={<PermissionGate permission="pacientes.ler"><PacientesPage /></PermissionGate>} />
          <Route path="laudos" element={<PermissionGate permission="laudos.ler"><LaudosPage /></PermissionGate>} />
          <Route path="cadastros" element={<Navigate to="/cadastros/medicos" replace />} />
          <Route path="cadastros/medicos" element={<PermissionGate permission="cadastros.ler"><CadastrosPage /></PermissionGate>} />
          <Route path="cadastros/solicitantes" element={<PermissionGate permission="cadastros.ler"><CadastrosPage /></PermissionGate>} />
          <Route path="cadastros/colaboradores" element={<PermissionGate permission="usuarios.ler"><CadastrosPage /></PermissionGate>} />
          <Route path="cadastros/equipamentos" element={<PermissionGate permission="cadastros.ler"><CadastrosPage /></PermissionGate>} />
          <Route path="cadastros/exames" element={<PermissionGate permission="cadastros.ler"><CadastrosPage /></PermissionGate>} />
          <Route path="cadastros/templates" element={<PermissionGate permission="cadastros.ler"><CadastrosPage /></PermissionGate>} />
          <Route path="cadastros/agendas" element={<PermissionGate permission="agendas.ler"><CadastrosPage /></PermissionGate>} />
          <Route path="clinica" element={<PermissionGate permission="clinica.ler"><ClinicaPage /></PermissionGate>} />
          <Route path="saas" element={<PermissionGate permission="saas.gerenciar"><SaaSPage /></PermissionGate>} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  )
}
