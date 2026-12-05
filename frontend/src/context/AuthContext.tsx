import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { ApiError, apiFetch } from '../lib/api'
import type { LoginPayload, RegisterPayload, User } from '../types/auth'

interface AuthContextValue {
  user: User | null
  isLoading: boolean
  login: (payload: LoginPayload) => Promise<User>
  register: (payload: RegisterPayload) => Promise<User>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let active = true

    async function restoreSession() {
      try {
        const currentUser = await apiFetch<User>('/api/v1/auth/me')
        if (active) {
          setUser(currentUser)
        }
      } catch (err) {
        if (active) {
          if (err instanceof ApiError && err.status === 401) {
            setUser(null)
          } else {
            setUser(null)
          }
        }
      } finally {
        if (active) {
          setIsLoading(false)
        }
      }
    }

    void restoreSession()
    return () => {
      active = false
    }
  }, [])

  async function login(payload: LoginPayload): Promise<User> {
    const authenticatedUser = await apiFetch<User>('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
    setUser(authenticatedUser)
    return authenticatedUser
  }

  async function register(payload: RegisterPayload): Promise<User> {
    const registeredUser = await apiFetch<User>('/api/v1/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
    setUser(registeredUser)
    return registeredUser
  }

  async function logout(): Promise<void> {
    try {
      await apiFetch<{ message: string }>('/api/v1/auth/logout', {
        method: 'POST',
      })
    } finally {
      setUser(null)
    }
  }

  return (
    <AuthContext.Provider value={{ user, isLoading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
