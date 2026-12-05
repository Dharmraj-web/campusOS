import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useAuth } from '../context/AuthContext'
import { apiFetch } from '../lib/api'
import type { Department } from '../types/auth'
import type { CampusEvent, EventCategory } from '../types/event'

const CATEGORIES: EventCategory[] = ['EVENT', 'NOTICE', 'WORKSHOP', 'EXAM']

const CATEGORY_BADGE_STYLES: Record<EventCategory, string> = {
  EVENT: 'border-indigo-200 bg-indigo-50 text-indigo-700',
  NOTICE: 'border-amber-200 bg-amber-50 text-amber-700',
  WORKSHOP: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  EXAM: 'border-rose-200 bg-rose-50 text-rose-700',
}

function formatDateTime(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) {
    return iso
  }
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

export default function EventsPage() {
  const { user } = useAuth()
  const canPost = user?.role === 'FACULTY' || user?.role === 'ADMIN'

  const [departments, setDepartments] = useState<Department[]>([])
  const [filterCategory, setFilterCategory] = useState<'' | EventCategory>('')
  const [filterDepartmentId, setFilterDepartmentId] = useState('')

  const [events, setEvents] = useState<CampusEvent[]>([])
  const [loading, setLoading] = useState(true)
  const [listError, setListError] = useState<string | null>(null)
  const [bannerSuccess, setBannerSuccess] = useState<string | null>(null)
  const [busyEventId, setBusyEventId] = useState<number | null>(null)

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState<EventCategory>('NOTICE')
  const [departmentId, setDepartmentId] = useState('')
  const [eventDate, setEventDate] = useState('')
  const [location, setLocation] = useState('')
  const [description, setDescription] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  useEffect(() => {
    let active = true

    async function loadDepartments() {
      try {
        const list = await apiFetch<Department[]>('/api/v1/departments')
        if (active) {
          setDepartments(list)
        }
      } catch {
        // Department dropdown falls back to Campus-Wide only
      }
    }

    void loadDepartments()
    return () => {
      active = false
    }
  }, [])

  const fetchEvents = useCallback(async () => {
    setLoading(true)
    setListError(null)
    try {
      const params = new URLSearchParams()
      if (filterCategory) params.set('category', filterCategory)
      if (filterDepartmentId) params.set('departmentId', filterDepartmentId)
      const query = params.toString()
      const endpoint = query ? `/api/v1/events?${query}` : '/api/v1/events'
      const data = await apiFetch<CampusEvent[]>(endpoint)
      setEvents(data)
    } catch (err) {
      setListError(
        err instanceof Error ? err.message : 'Failed to load events and notices',
      )
    } finally {
      setLoading(false)
    }
  }, [filterCategory, filterDepartmentId])

  useEffect(() => {
    void fetchEvents()
  }, [fetchEvents])

  function handleResetFilters() {
    setFilterCategory('')
    setFilterDepartmentId('')
  }

  async function handleCreateSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)
    setSubmitting(true)

    try {
      const created = await apiFetch<CampusEvent>('/api/v1/events', {
        method: 'POST',
        body: JSON.stringify({
          title,
          description,
          category,
          eventDate: eventDate ? new Date(eventDate).toISOString() : null,
          location: location.trim() ? location : undefined,
          departmentId: departmentId ? Number(departmentId) : null,
        }),
      })

      setTitle('')
      setCategory('NOTICE')
      setDepartmentId('')
      setEventDate('')
      setLocation('')
      setDescription('')
      setIsModalOpen(false)
      setBannerSuccess(`Published "${created.title}".`)
      await fetchEvents()
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to post announcement',
      )
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDelete(eventId: number) {
    setBusyEventId(eventId)
    setListError(null)
    setBannerSuccess(null)
    try {
      await apiFetch<void>(`/api/v1/events/${eventId}`, {
        method: 'DELETE',
      })
      setBannerSuccess('Announcement deleted.')
      await fetchEvents()
    } catch (err) {
      setListError(
        err instanceof Error ? err.message : 'Failed to delete announcement',
      )
    } finally {
      setBusyEventId(null)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Campus Feed
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Events &amp; Notices
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Stay up to date with official notices, workshops, seminars, and exam schedules.
          </p>
        </div>

        {canPost && (
          <button
            type="button"
            onClick={() => {
              setFormError(null)
              setIsModalOpen(true)
            }}
            className="inline-flex items-center justify-center rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            Post Announcement
          </button>
        )}
      </div>

      {bannerSuccess && (
        <div
          role="status"
          className="flex items-center justify-between gap-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700"
        >
          <span>{bannerSuccess}</span>
          <button
            type="button"
            onClick={() => setBannerSuccess(null)}
            className="text-xs font-semibold text-emerald-800 hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {listError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
        >
          {listError}
        </div>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid gap-3 sm:grid-cols-3">
          <select
            aria-label="Filter by category"
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value as '' | EventCategory)}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-800 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
          >
            <option value="">All Categories</option>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by department"
            value={filterDepartmentId}
            onChange={(e) => setFilterDepartmentId(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-800 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
          >
            <option value="">All Departments</option>
            {departments.map((dept) => (
              <option key={dept.id} value={dept.id}>
                {dept.name} ({dept.code})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleResetFilters}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
          >
            Reset
          </button>
        </div>
      </section>

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500 shadow-sm">
          Loading events and notices...
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <p className="text-sm font-medium text-slate-700">
            {filterCategory || filterDepartmentId
              ? 'No events or notices match the selected filters.'
              : 'No events or notices have been posted yet.'}
          </p>
          {(filterCategory || filterDepartmentId) && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="mt-3 inline-flex items-center rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {events.map((item) => {
            const canDelete =
              user?.role === 'ADMIN' || user?.id === item.createdById
            const isBusy = busyEventId === item.id

            return (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${CATEGORY_BADGE_STYLES[item.category]}`}
                    >
                      {item.category}
                    </span>
                    <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                      {item.departmentName ?? 'Campus-Wide'}
                    </span>
                  </div>

                  <h2 className="text-base font-semibold text-slate-900">
                    {item.title}
                  </h2>

                  <p className="whitespace-pre-line text-sm text-slate-600 leading-relaxed">
                    {item.description}
                  </p>

                  {(item.eventDate || item.location) && (
                    <dl className="rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 text-xs text-slate-600 space-y-1">
                      {item.eventDate && (
                        <div className="flex items-center justify-between gap-2">
                          <dt className="font-medium text-slate-500">Scheduled</dt>
                          <dd className="font-medium text-slate-800">
                            {formatDateTime(item.eventDate)}
                          </dd>
                        </div>
                      )}
                      {item.location && (
                        <div className="flex items-center justify-between gap-2">
                          <dt className="font-medium text-slate-500">Location</dt>
                          <dd className="font-medium text-slate-800">{item.location}</dd>
                        </div>
                      )}
                    </dl>
                  )}
                </div>

                <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-4 text-xs text-slate-500">
                  <span>
                    Posted by{' '}
                    <span className="font-medium text-slate-700">
                      {item.createdByName}
                    </span>{' '}
                    ({item.createdByRole})
                  </span>

                  {canDelete && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleDelete(item.id)}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      Delete
                    </button>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}

      {isModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="post-event-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
        >
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="post-event-title"
                  className="text-lg font-bold tracking-tight text-slate-900"
                >
                  Post Announcement
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Publish an event, workshop, exam alert, or general campus notice.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="rounded-lg px-2 py-1 text-sm font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-700"
              >
                Close
              </button>
            </div>

            {formError && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
              >
                {formError}
              </div>
            )}

            <form onSubmit={handleCreateSubmit} className="mt-5 space-y-4">
              <div>
                <label htmlFor="eventTitle" className="block text-sm font-medium text-slate-700">
                  Title
                </label>
                <input
                  id="eventTitle"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="End-Semester Practical Exam Schedule"
                  className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="eventCategory" className="block text-sm font-medium text-slate-700">
                    Category
                  </label>
                  <select
                    id="eventCategory"
                    required
                    value={category}
                    onChange={(e) => setCategory(e.target.value as EventCategory)}
                    className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="eventDepartment" className="block text-sm font-medium text-slate-700">
                    Department <span className="font-normal text-slate-400">(optional)</span>
                  </label>
                  <select
                    id="eventDepartment"
                    value={departmentId}
                    onChange={(e) => setDepartmentId(e.target.value)}
                    className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                  >
                    <option value="">Campus-Wide</option>
                    {departments.map((dept) => (
                      <option key={dept.id} value={dept.id}>
                        {dept.name} ({dept.code})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="eventDateTime" className="block text-sm font-medium text-slate-700">
                    Event Date/Time <span className="font-normal text-slate-400">(optional)</span>
                  </label>
                  <input
                    id="eventDateTime"
                    type="datetime-local"
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                  />
                </div>

                <div>
                  <label htmlFor="eventLocation" className="block text-sm font-medium text-slate-700">
                    Location <span className="font-normal text-slate-400">(optional)</span>
                  </label>
                  <input
                    id="eventLocation"
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Main Auditorium"
                    className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="eventDescription" className="block text-sm font-medium text-slate-700">
                  Description
                </label>
                <textarea
                  id="eventDescription"
                  rows={4}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Share full details, instructions, or agenda..."
                  className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-slate-900 px-5 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? 'Publishing...' : 'Publish Announcement'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
