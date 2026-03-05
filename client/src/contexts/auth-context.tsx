import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { setAuthToken } from '../lib/api-client'
import { authApi } from '../lib/auth-api'
import type { User } from '../types/api'

const STORAGE_KEYS = {
  accessToken: 'membership_access_token',
  refreshToken: 'membership_refresh_token',
  deviceId: 'membership_device_id',
  user: 'membership_user',
} as const

interface AuthState {
  user: User | null
  accessToken: string | null
  isInitialized: boolean
}

interface AuthContextValue extends AuthState {
  login: (email: string, password: string) => Promise<void>
  register: (params: {
    email: string
    password: string
    firstName: string
    lastName?: string
    middleName?: string
  }) => Promise<void>
  logout: () => void
  isAuthenticated: boolean
}

const AuthContext = createContext<AuthContextValue | null>(null)

function loadStored(): Partial<AuthState> {
  try {
    const accessToken = localStorage.getItem(STORAGE_KEYS.accessToken)
    const userRaw = localStorage.getItem(STORAGE_KEYS.user)
    const user = userRaw ? (JSON.parse(userRaw) as User) : null
    return { accessToken, user }
  } catch {
    return {}
  }
}

function persist(accessToken: string | null, refreshToken: string | null, deviceId: string | null, user: User | null) {
  if (accessToken) localStorage.setItem(STORAGE_KEYS.accessToken, accessToken)
  else localStorage.removeItem(STORAGE_KEYS.accessToken)
  if (refreshToken) localStorage.setItem(STORAGE_KEYS.refreshToken, refreshToken)
  else localStorage.removeItem(STORAGE_KEYS.refreshToken)
  if (deviceId) localStorage.setItem(STORAGE_KEYS.deviceId, deviceId)
  else localStorage.removeItem(STORAGE_KEYS.deviceId)
  if (user) localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(user))
  else localStorage.removeItem(STORAGE_KEYS.user)
}

function clearStorage() {
  Object.values(STORAGE_KEYS).forEach((k) => localStorage.removeItem(k))
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    accessToken: null,
    isInitialized: false,
  })

  useEffect(() => {
    const stored = loadStored()
    if (stored.accessToken && stored.user) {
      setAuthToken(stored.accessToken)
      setState({
        accessToken: stored.accessToken,
        user: stored.user,
        isInitialized: true,
      })
    } else {
      setAuthToken(null)
      setState((s) => ({ ...s, isInitialized: true }))
    }
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    const res = await authApi.login(email, password)
    setAuthToken(res.accessToken)
    persist(
      res.accessToken,
      res.userToken.refreshToken,
      res.userToken.deviceId,
      res.user
    )
    setState({
      accessToken: res.accessToken,
      user: res.user,
      isInitialized: true,
    })
  }, [])

  const register = useCallback(
    async (params: {
      email: string
      password: string
      firstName: string
      lastName?: string
      middleName?: string
    }) => {
      await authApi.register({
        ...params,
        email: params.email,
        password: params.password,
        firstName: params.firstName,
      })
      // Then log in
      await login(params.email, params.password)
    },
    [login]
  )

  const logout = useCallback(() => {
    setAuthToken(null)
    clearStorage()
    setState({ user: null, accessToken: null, isInitialized: true })
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      ...state,
      login,
      register,
      logout,
      isAuthenticated: !!state.accessToken && !!state.user,
    }),
    [state, login, register, logout]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
