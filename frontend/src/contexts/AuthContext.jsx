import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api } from '../lib/api'
import { supabase } from '../lib/supabase'

const AuthContext = createContext(null)

function authError(error) {
  return new Error(error?.message || 'Não foi possível autenticar.')
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [profile, setProfile] = useState(null)
  const [profileLoading, setProfileLoading] = useState(false)
  const [selectedClinicId, setSelectedClinicId] = useState(() => localStorage.getItem('aktismed.clinicaId'))

  const refreshProfile = useCallback(async () => {
    if (!session) {
      setProfile(null)
      return null
    }

    setProfileLoading(true)
    try {
      const current = await api.get('/auth/eu')
      setProfile(current)
      return current
    } catch (error) {
      if (error.status === 404) {
        const pending = {
          authUserId: session.user.id,
          nome: session.user.user_metadata?.nome || session.user.email?.split('@')[0] || '',
          email: session.user.email || '',
          tipo: '',
          cadastroPendente: true,
          permissoes: [],
        }
        setProfile(pending)
        return pending
      }
      setProfile(null)
      throw error
    } finally {
      setProfileLoading(false)
    }
  }, [session])

  useEffect(() => {
    let active = true
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return
      setSession(data.session)
      setAuthLoading(false)
    })

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return
      setSession(nextSession)
      setAuthLoading(false)
      if (!nextSession) {
        setProfile(null)
        localStorage.removeItem('aktismed.clinicaId')
        setSelectedClinicId(null)
      }
    })

    return () => {
      active = false
      listener.subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (!session) return
    refreshProfile().catch(() => {})
  }, [refreshProfile, session])

  const signIn = useCallback(async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw authError(error)
  }, [])

  const signUp = useCallback(async ({ nome, email, password }) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { nome } },
    })
    if (error) throw authError(error)
    return data
  }, [])

  const signOut = useCallback(async () => {
    await supabase.auth.signOut()
    setProfile(null)
  }, [])

  const registerClinic = useCallback(async (dados) => {
    const clinica = await api.post('/auth/registrar-clinica', dados)
    await refreshProfile()
    return clinica
  }, [refreshProfile])

  const selectClinic = useCallback((clinicaId) => {
    if (clinicaId) localStorage.setItem('aktismed.clinicaId', clinicaId)
    else localStorage.removeItem('aktismed.clinicaId')
    setSelectedClinicId(clinicaId || null)
  }, [])

  const value = useMemo(() => ({
    session,
    user: session?.user || null,
    authLoading,
    profile,
    profileLoading,
    selectedClinicId,
    signIn,
    signUp,
    signOut,
    registerClinic,
    refreshProfile,
    selectClinic,
    hasPermission: (permission) => Boolean(profile?.permissoes?.includes(permission)),
  }), [session, authLoading, profile, profileLoading, selectedClinicId, signIn, signUp, signOut, registerClinic, refreshProfile, selectClinic])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth deve ser usado dentro de AuthProvider.')
  return context
}
