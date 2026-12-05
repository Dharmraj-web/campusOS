export type UserRole = 'STUDENT' | 'FACULTY' | 'ADMIN'

export interface User {
  id: number
  fullName: string
  email: string
  role: UserRole
  departmentId: number | null
  departmentName: string | null
  isActive: boolean
}

export interface Department {
  id: number
  name: string
  code: string
}

export interface LoginPayload {
  email: string
  password: string
}

export interface RegisterPayload {
  fullName: string
  email: string
  password: string
  departmentId: number
}
