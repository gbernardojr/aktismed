import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { LoadingScreen } from './ui'

export function RequireAuth({ children }) {
  const { session, profile, authLoading, profileLoading } = useAuth()
  const location = useLocation()

  if (authLoading || (session && profileLoading && !profile)) return <LoadingScreen label="Preparando seu ambiente..." />
  if (!session) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (profile?.cadastroPendente) return <Navigate to="/cadastrar-clinica" replace />
  if (!profile) return <LoadingScreen label="Carregando perfil..." />
  return children
}

export function PublicOnly({ children }) {
  const { session, profile, authLoading, profileLoading } = useAuth()
  if (authLoading || (session && profileLoading && !profile)) return <LoadingScreen />
  if (session) return <Navigate to={profile?.cadastroPendente ? '/cadastrar-clinica' : '/'} replace />
  return children
}

export function RegistrationRoute({ children }) {
  const { session, profile, authLoading, profileLoading } = useAuth()
  if (authLoading || (session && profileLoading && !profile)) return <LoadingScreen label="Verificando cadastro..." />
  if (session && profile && !profile.cadastroPendente) return <Navigate to="/" replace />
  return children
}

export function PermissionGate({ permission, children }) {
  const { hasPermission } = useAuth()
  return hasPermission(permission) ? children : <Navigate to="/" replace />
}
