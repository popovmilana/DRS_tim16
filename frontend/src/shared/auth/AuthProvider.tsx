import { useMemo, useState, type ReactNode } from 'react'
import { tokenStore } from '../api/client'
import type { Role } from '../api/types'
import { AuthContext, type AuthState, type AuthUser } from './authContext'

function decodeToken(token: string): AuthUser | null {
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    const payload = JSON.parse(atob(base64)) as { sub: string; role: Role; exp: number }
    if (payload.exp * 1000 < Date.now()) return null
    return { id: Number(payload.sub), role: payload.role }
  } catch {
    return null
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => {
    const token = tokenStore.get()
    return token ? decodeToken(token) : null
  })

  const value = useMemo<AuthState>(
    () => ({
      user,
      isAuthenticated: user !== null,
      hasRole: (...roles) => user !== null && roles.includes(user.role),
      saveToken(token) {
        tokenStore.set(token)
        setUser(decodeToken(token))
      },
      clearSession() {
        tokenStore.clear()
        setUser(null)
      },
    }),
    [user],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}