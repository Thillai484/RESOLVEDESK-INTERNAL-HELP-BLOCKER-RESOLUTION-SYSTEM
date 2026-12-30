import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth'
import { auth, provider } from '../services/firebase'
import { authApi } from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user,    setUser]    = useState(null)   // Firebase user
  const [profile, setProfile] = useState(null)   // Backend profile
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState(null)

  const loadProfile = useCallback(async (firebaseUser) => {
    if (!firebaseUser) { setProfile(null); return }
    try {
      const idToken = await firebaseUser.getIdToken()
      const { data } = await authApi.verify(idToken)
      setProfile(data)
      setError(null)
    } catch (err) {
      const msg = err.response?.data?.message || err.message
      setError(msg)
      setProfile(null)
    }
  }, [])

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser)
      await loadProfile(firebaseUser)
      setLoading(false)
    })
    return unsub
  }, [loadProfile])

  const loginWithGoogle = async () => {
    setError(null)
    try {
      const result = await signInWithPopup(auth, provider)
      await loadProfile(result.user)
    } catch (err) {
      setError(err.message)
      throw err
    }
  }

  const registerWithInvitation = async (invitationToken) => {
    setError(null)
    try {
      const result = await signInWithPopup(auth, provider)
      const idToken = await result.user.getIdToken()
      const { data } = await authApi.register(idToken, invitationToken)
      setProfile(data)
    } catch (err) {
      setError(err.response?.data?.message || err.message)
      throw err
    }
  }

  const logout = async () => {
    await signOut(auth)
    setUser(null)
    setProfile(null)
  }

  const refreshProfile = async () => {
    if (user) await loadProfile(user)
  }

  return (
    <AuthContext.Provider value={{
      user, profile, loading, error,
      loginWithGoogle, registerWithInvitation, logout, refreshProfile,
      isAuthenticated: !!profile,
      role: profile?.role,
      isAdmin:   profile?.role === 'ADMIN',
      isManager: profile?.role === 'MANAGER',
      isAgent:   profile?.role === 'SUPPORT_AGENT',
      isEmployee: profile?.role === 'EMPLOYEE',
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
