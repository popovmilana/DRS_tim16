import { createContext } from 'react'
import type { Role } from '../api/types'

export interface AuthUser {
  id: number
  role: Role
}

export interface AuthState {
  user: AuthUser | null
  isAuthenticated: boolean
  hasRole: (...roles: Role[]) => boolean
  saveToken: (token: string) => void
  clearSession: () => void
}

export const AuthContext = createContext<AuthState | null>(null)