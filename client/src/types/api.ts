/** API types from FRONTEND_API_DOCUMENTATION.md */

export type Status = 'ACTIVE' | 'INACTIVE'
export type UserType = 'SUPER_ADMIN' | 'ADMIN' | 'MEMBER' | 'GUEST'
export type ActionScope = 'OWN' | 'ORGANIZATION' | 'ALL'

export interface User {
  id: string
  firstName: string
  middleName: string | null
  lastName: string | null
  userType: UserType
  email: string
  contactNumber: string | null
  avatarUrl: string | null
  username: string | null
  status: Status
  lastLoginAt: string | null
  createdAt: string
  updatedAt: string
}

export interface Organization {
  id: string
  name: string
  description: string | null
  logoUrl: string | null
  website: string | null
  status: Status
  createdAt: string
  updatedAt: string
}

export interface Role {
  id: string
  name: string
  slug: string
  description: string | null
  createdAt: string
  updatedAt: string
}

export interface Module {
  id: string
  name: string
  slug: string
  description: string | null
  createdAt: string
  updatedAt: string
}

export interface Action {
  id: string
  name: string
  slug: string
  description: string | null
  moduleId: string | null
  createdAt: string
  updatedAt: string
}

export interface RoleAction {
  id: string
  roleId: string
  actionId: string
  scope: ActionScope
  createdAt: string
  updatedAt: string
  action?: Action
}

export interface PaginatedMeta {
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface LoginResponse {
  user: User
  accessToken: string
  userToken: {
    refreshToken: string
    deviceId: string
    deviceName: string
    expiresAt: string
  }
}

export interface RefreshResponse {
  status: 'success'
  accessToken: string
}

export interface ValidationError {
  error: 'Validation failed'
  details: { fieldErrors: Record<string, string[]>; formErrors: string[] }
}
