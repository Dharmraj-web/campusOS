import type { UserRole } from './auth'

export type ResourceType = 'NOTES' | 'PYQ' | 'SYLLABUS' | 'REFERENCE'

export type ResourceStatus = 'PENDING' | 'APPROVED' | 'REJECTED'

export interface AcademicResource {
  id: number
  title: string
  description: string | null
  resourceType: ResourceType
  resourceUrl: string
  subject: string
  semester: number
  departmentId: number
  departmentName: string
  uploadedById: number
  uploadedByName: string
  uploadedByRole: UserRole
  status: ResourceStatus
  reviewedByName: string | null
  createdAt: string
}

export interface CreateResourcePayload {
  title: string
  description?: string
  resourceType: ResourceType
  resourceUrl: string
  subject: string
  semester: number
  departmentId: number
}
