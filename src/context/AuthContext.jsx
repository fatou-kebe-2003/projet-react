import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import * as authApi from '../api/auth'
import { roleOf } from '../api/normalize'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem('user')
    return raw ? JSON.parse(raw) : null
  })
  const [mustChangePassword, setMustChangePassword] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) {
      setLoading(false)
      return
    }
    authApi
      .me()
      .then((data) => {
        const currentUser = data?.user ?? data
        setUser(currentUser)
        localStorage.setItem('user', JSON.stringify(currentUser))
        setMustChangePassword(Boolean(data?.must_change_password ?? currentUser?.must_change_password))
      })
      .catch(() => {
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        setUser(null)
      })
      .finally(() => setLoading(false))
  }, [])

  // Déclenché par l'intercepteur Axios (client.js) quand un appel API
  // renvoie 401 en cours de session (ex : token révoqué par une nouvelle
  // connexion ailleurs). On nettoie l'état React ; ProtectedRoute renvoie
  // alors naturellement vers /login, sans rechargement de page.
  useEffect(() => {
    const handleSessionExpired = () => {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      setUser(null)
      setMustChangePassword(false)
    }
    window.addEventListener('auth:session-expired', handleSessionExpired)
    return () => window.removeEventListener('auth:session-expired', handleSessionExpired)
  }, [])

  const login = useCallback(async (email, password) => {
    const data = await authApi.login(email, password)
    const currentUser = data?.user ?? data?.data?.user ?? data?.data
    const token = data?.token ?? data?.access_token ?? data?.data?.token
    if (!token || !currentUser) throw new Error('Réponse de connexion invalide.')
    localStorage.setItem('token', token)
    localStorage.setItem('user', JSON.stringify(currentUser))
    setUser(currentUser)
    setMustChangePassword(Boolean(data?.must_change_password ?? currentUser?.must_change_password))
    return data
  }, [])

  const logout = useCallback(async () => {
    try {
      await authApi.logout()
    } catch {
      // on nettoie quand même la session locale
    }
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    setUser(null)
  }, [])

  const clearMustChangePassword = useCallback(() => {
    setMustChangePassword(false)
    setUser((prev) => {
      if (!prev) return prev
      const updated = { ...prev, must_change_password: false }
      localStorage.setItem('user', JSON.stringify(updated))
      return updated
    })
  }, [])

  const value = {
    user,
    loading,
    mustChangePassword,
    isAuthenticated: Boolean(user),
    isManager: roleOf(user) === 'manager',
    isLeadDev: roleOf(user) === 'lead_dev',
    isDeveloper: roleOf(user) === 'developer',
    login,
    logout,
    clearMustChangePassword,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth doit être utilisé dans un AuthProvider')
  return ctx
}
