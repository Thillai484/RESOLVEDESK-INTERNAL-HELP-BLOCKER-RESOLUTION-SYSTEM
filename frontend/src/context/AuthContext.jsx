import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
} from 'firebase/auth'
import { auth, provider } from '../services/firebase'
import { authApi } from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user,    setUser]    = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState(null)

  const clearError = useCallback(() => setError(null), [])

  const loadProfile = useCallback(async (firebaseUser) => {
    if (!firebaseUser) { setProfile(null); return }
    try {
      const idToken = await firebaseUser.getIdToken(true) // force refresh
      const { data } = await authApi.verify(idToken)
      setProfile(data)
      setError(null)
    } catch (err) {
      const msg = err.response?.data?.message || err.message || String(err)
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

  /* ── Google sign-in ─────────────────────────────── */
  const loginWithGoogle = async () => {
    setError(null)
    try {
      const result = await signInWithPopup(auth, provider)
      await loadProfile(result.user)
    } catch (err) {
      setError(err.message || String(err))
      throw err
    }
  }

  /* ── Email/Password sign-in ─────────────────────── */
  const loginWithEmail = async (email, password) => {
    setError(null)
    try {
      const result = await signInWithEmailAndPassword(auth, email, password)
      await loadProfile(result.user)
    } catch (err) {
      setError(err.message || String(err))
      throw err
    }
  }

  /* ── Invitation registration (Google or email/password) ── */
  const registerWithInvitation = async (invitationToken, details = {}) => {
    setError(null)
    try {
      if (details.idToken) {
        const { data } = await authApi.register({
          idToken: details.idToken, invitationToken,
          phoneNumber: details.phoneNumber,
        })
        setProfile(data)
        return data
      }
      // Email/password mode — backend creates the Firebase user
      const { data } = await authApi.register({
        invitationToken,
        email: details.email,
        password: details.password,
        fullName: details.fullName,
        phoneNumber: details.phoneNumber,
      })
      await signInWithEmailAndPassword(auth, details.email, details.password)
      setProfile(data)
      return data
    } catch (err) {
      setError(err.response?.data?.message || err.message)
      throw err
    }
  }

  /* ── Company administrator self-registration ─────── */
  const registerCompany = async (payload) => {
    setError(null)
    try {
      // Google mode: get a Firebase ID token via popup, send to backend
      if (payload.useGoogle) {
        const result = await signInWithPopup(auth, provider)
        const idToken = await result.user.getIdToken(true)
        const { data } = await authApi.registerCompany({
          idToken,
          email: result.user.email || undefined,
          fullName: result.user.displayName || result.user.email?.split('@')[0] || 'Administrator',
          companyName: payload.companyName.trim(),
          phoneNumber: payload.phoneNumber || undefined,
        })
        setProfile(data)
        return data
      }
      const { data } = await authApi.registerCompany(payload)
      // Establish the Firebase session so subsequent API calls carry a token
      await signInWithEmailAndPassword(auth, payload.email, payload.password)
      setProfile(data)
      return data
    } catch (err) {
      setError(err.response?.data?.message || err.message)
      throw err
    }
  }

  /* ── Password reset ──────────────────────────────── */
  const sendResetEmail = async (email) => {
    await sendPasswordResetEmail(auth, email)
  }

  /* ── Sign out ───────────────────────────────────── */
  const logout = async () => {
    await signOut(auth)
    setUser(null)
    setProfile(null)
    setError(null)
  }

  const refreshProfile = async () => {
    if (user) await loadProfile(user)
  }

  return (
    <AuthContext.Provider value={{
      user, profile, loading, error,
      clearError,
      loginWithGoogle,
      loginWithEmail,
      registerWithInvitation,
      registerCompany,
      sendResetEmail,
      logout,
      refreshProfile,
      isAuthenticated: !!profile,
      role:       profile?.role,
      isAdmin:    profile?.role === 'ADMIN',
      isManager:  profile?.role === 'MANAGER',
      isAgent:    profile?.role === 'SUPPORT_AGENT',
      isEmployee: profile?.role === 'EMPLOYEE',
      companyName: profile?.companyName,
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
