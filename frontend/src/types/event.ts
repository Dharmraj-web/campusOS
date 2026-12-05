import type { UserRole } from './auth'

export type EventCategory = 'EVENT' | 'NOTICE' | 'WORKSHOP' | 'EXAM'

export interface CampusEvent {
  id: number
  title: string
  description: string
  category: EventCategory
  eventDate: string | null
  location: string | null
  departmentId: number | null
  departmentName: string | null
  createdById: number
  createdByName: string
  createdByRole: UserRole
  createdAt: string
}

export interface CreateEventPayload {
  title: string
  description: string
  category: EventCategory
  eventDate?: string | null
  location?: string
  departmentId?: number | null
}
