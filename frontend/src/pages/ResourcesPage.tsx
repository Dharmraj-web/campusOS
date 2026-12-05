import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useAuth } from '../context/AuthContext'
import { apiFetch } from '../lib/api'
import type { Department } from '../types/auth'
import type {
  AcademicResource,
  ResourceStatus,
  ResourceType,
} from '../types/resource'

type ActiveTab = 'browse' | 'mine' | 'pending'

const RESOURCE_TYPES: ResourceType[] = ['NOTES', 'PYQ', 'SYLLABUS', 'REFERENCE']
const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8]

const STATUS_BADGE_STYLES: Record<ResourceStatus, string> = {
  APPROVED: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  PENDING: 'border-amber-200 bg-amber-50 text-amber-700',
  REJECTED: 'border-red-200 bg-red-50 text-red-700',
}

const TYPE_BADGE_STYLES: Record<ResourceType, string> = {
  NOTES: 'border-slate-200 bg-slate-100 text-slate-700',
  PYQ: 'border-indigo-200 bg-indigo-50 text-indigo-700',
  SYLLABUS: 'border-sky-200 bg-sky-50 text-sky-700',
  REFERENCE: 'border-violet-200 bg-violet-50 text-violet-700',
}

export default function ResourcesPage() {
  const { user } = useAuth()
  const isReviewer = user?.role === 'FACULTY' || user?.role === 'ADMIN'

  const [activeTab, setActiveTab] = useState<ActiveTab>('browse')
  const [departments, setDepartments] = useState<Department[]>([])

  // Browse filters
  const [filterDepartmentId, setFilterDepartmentId] = useState('')
  const [filterSemester, setFilterSemester] = useState('')
  const [filterType, setFilterType] = useState<'' | ResourceType>('')

  // List state
  const [resources, setResources] = useState<AcademicResource[]>([])
  const [loading, setLoading] = useState(true)
  const [listError, setListError] = useState<string | null>(null)
  const [bannerSuccess, setBannerSuccess] = useState<string | null>(null)
  const [busyResourceId, setBusyResourceId] = useState<number | null>(null)

  // Upload modal state
  const [isUploadOpen, setIsUploadOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [subject, setSubject] = useState('')
  const [departmentId, setDepartmentId] = useState(
    user?.departmentId ? String(user.departmentId) : '',
  )
  const [semester, setSemester] = useState('1')
  const [resourceType, setResourceType] = useState<ResourceType>('NOTES')
  const [resourceUrl, setResourceUrl] = useState('')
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
        // Department filter falls back gracefully if unavailable
      }
    }

    void loadDepartments()
    return () => {
      active = false
    }
  }, [])

  const fetchResources = useCallback(async () => {
    setLoading(true)
    setListError(null)

    try {
      let endpoint = '/api/v1/resources'
      if (activeTab === 'browse') {
        const params = new URLSearchParams()
        if (filterDepartmentId) params.set('departmentId', filterDepartmentId)
        if (filterSemester) params.set('semester', filterSemester)
        if (filterType) params.set('type', filterType)
        const query = params.toString()
        if (query) {
          endpoint = `${endpoint}?${query}`
        }
      } else if (activeTab === 'mine') {
        endpoint = '/api/v1/resources/mine'
      } else {
        endpoint = '/api/v1/resources/pending'
      }

      const data = await apiFetch<AcademicResource[]>(endpoint)
      setResources(data)
    } catch (err) {
      setListError(
        err instanceof Error ? err.message : 'Failed to load academic resources',
      )
    } finally {
      setLoading(false)
    }
  }, [activeTab, filterDepartmentId, filterSemester, filterType])

  useEffect(() => {
    void fetchResources()
  }, [fetchResources])

  function handleResetFilters() {
    setFilterDepartmentId('')
    setFilterSemester('')
    setFilterType('')
  }

  function openUploadModal() {
    setFormError(null)
    if (!departmentId && user?.departmentId) {
      setDepartmentId(String(user.departmentId))
    }
    setIsUploadOpen(true)
  }

  async function handleUploadSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)

    if (!departmentId) {
      setFormError('Please select a department')
      return
    }

    setSubmitting(true)
    try {
      const created = await apiFetch<AcademicResource>('/api/v1/resources', {
        method: 'POST',
        body: JSON.stringify({
          title,
          description: description.trim() ? description : undefined,
          resourceType,
          resourceUrl,
          subject,
          semester: Number(semester),
          departmentId: Number(departmentId),
        }),
      })

      setTitle('')
      setSubject('')
      setResourceUrl('')
      setDescription('')
      setSemester('1')
      setResourceType('NOTES')
      setIsUploadOpen(false)

      setBannerSuccess(
        created.status === 'APPROVED'
          ? `"${created.title}" published to Academic Resources.`
          : `"${created.title}" submitted for faculty review.`,
      )

      await fetchResources()
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to upload resource',
      )
    } finally {
      setSubmitting(false)
    }
  }

  async function handleReview(resourceId: number, action: 'approve' | 'reject') {
    setBusyResourceId(resourceId)
    setListError(null)
    setBannerSuccess(null)
    try {
      await apiFetch<AcademicResource>(`/api/v1/resources/${resourceId}/${action}`, {
        method: 'PATCH',
      })
      setBannerSuccess(
        action === 'approve'
          ? 'Resource approved and published.'
          : 'Resource rejected.',
      )
      await fetchResources()
    } catch (err) {
      setListError(
        err instanceof Error ? err.message : `Failed to ${action} resource`,
      )
    } finally {
      setBusyResourceId(null)
    }
  }

  async function handleDelete(resourceId: number) {
    setBusyResourceId(resourceId)
    setListError(null)
    setBannerSuccess(null)
    try {
      await apiFetch<void>(`/api/v1/resources/${resourceId}`, {
        method: 'DELETE',
      })
      setBannerSuccess('Resource deleted.')
      await fetchResources()
    } catch (err) {
      setListError(
        err instanceof Error ? err.message : 'Failed to delete resource',
      )
    } finally {
      setBusyResourceId(null)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Knowledge Hub
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Academic Resources
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Share and browse approved notes, previous year papers, syllabi, and references.
          </p>
        </div>

        <button
          type="button"
          onClick={openUploadModal}
          className="inline-flex items-center justify-center rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
        >
          Upload Resource
        </button>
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

      <div className="border-b border-slate-200 flex gap-2 overflow-x-auto">
        <TabButton
          active={activeTab === 'browse'}
          onClick={() => setActiveTab('browse')}
          label="Browse Approved"
        />
        <TabButton
          active={activeTab === 'mine'}
          onClick={() => setActiveTab('mine')}
          label="My Uploads"
        />
        {isReviewer && (
          <TabButton
            active={activeTab === 'pending'}
            onClick={() => setActiveTab('pending')}
            label="Pending Review"
          />
        )}
      </div>

      {activeTab === 'browse' && (
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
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

            <select
              aria-label="Filter by semester"
              value={filterSemester}
              onChange={(e) => setFilterSemester(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-800 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
            >
              <option value="">All Semesters</option>
              {SEMESTERS.map((sem) => (
                <option key={sem} value={sem}>
                  Semester {sem}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by type"
              value={filterType}
              onChange={(e) => setFilterType(e.target.value as '' | ResourceType)}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-800 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
            >
              <option value="">All Types</option>
              {RESOURCE_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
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
      )}

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500 shadow-sm">
          Loading resources...
        </div>
      ) : resources.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <p className="text-sm font-medium text-slate-700">
            {activeTab === 'browse' &&
              (filterDepartmentId || filterSemester || filterType
                ? 'No approved resources match the selected filters.'
                : 'No approved academic resources have been published yet.')}
            {activeTab === 'mine' && 'You have not uploaded any academic resources yet.'}
            {activeTab === 'pending' && 'No resources are currently pending review.'}
          </p>
          {activeTab === 'browse' && (filterDepartmentId || filterSemester || filterType) && (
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
          {resources.map((resource) => {
            const canDelete =
              user?.role === 'ADMIN' || user?.id === resource.uploadedById
            const isBusy = busyResourceId === resource.id

            return (
              <article
                key={resource.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${TYPE_BADGE_STYLES[resource.resourceType]}`}
                    >
                      {resource.resourceType}
                    </span>
                    <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                      Sem {resource.semester}
                    </span>
                    {activeTab === 'mine' && (
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${STATUS_BADGE_STYLES[resource.status]}`}
                      >
                        {resource.status}
                      </span>
                    )}
                  </div>

                  <div>
                    <h2 className="text-base font-semibold text-slate-900">
                      {resource.title}
                    </h2>
                    <p className="mt-0.5 text-sm font-medium text-slate-600">
                      {resource.subject} · {resource.departmentName}
                    </p>
                  </div>

                  {resource.description && (
                    <p className="text-sm text-slate-500 leading-relaxed">
                      {resource.description}
                    </p>
                  )}
                </div>

                <div className="mt-5 border-t border-slate-100 pt-4 space-y-3">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>
                      Uploaded by{' '}
                      <span className="font-medium text-slate-700">
                        {resource.uploadedByName}
                      </span>{' '}
                      ({resource.uploadedByRole})
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={resource.resourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
                    >
                      Open Link
                    </a>

                    {activeTab === 'pending' && isReviewer && (
                      <>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleReview(resource.id, 'approve')}
                          className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleReview(resource.id, 'reject')}
                          className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          Reject
                        </button>
                      </>
                    )}

                    {canDelete && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleDelete(resource.id)}
                        className="ml-auto rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {isUploadOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="upload-resource-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
        >
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="upload-resource-title"
                  className="text-lg font-bold tracking-tight text-slate-900"
                >
                  Upload Academic Resource
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Faculty and Admin uploads are auto-approved; Student uploads go to Pending Review.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsUploadOpen(false)}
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

            <form onSubmit={handleUploadSubmit} className="mt-5 space-y-4">
              <div>
                <label htmlFor="resTitle" className="block text-sm font-medium text-slate-700">
                  Title
                </label>
                <input
                  id="resTitle"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Operating Systems Unit 3 Notes"
                  className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="resSubject" className="block text-sm font-medium text-slate-700">
                    Subject
                  </label>
                  <input
                    id="resSubject"
                    type="text"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Operating Systems"
                    className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                  />
                </div>

                <div>
                  <label htmlFor="resDepartment" className="block text-sm font-medium text-slate-700">
                    Department
                  </label>
                  <select
                    id="resDepartment"
                    required
                    value={departmentId}
                    onChange={(e) => setDepartmentId(e.target.value)}
                    className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                  >
                    <option value="">Select department</option>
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
                  <label htmlFor="resSemester" className="block text-sm font-medium text-slate-700">
                    Semester
                  </label>
                  <select
                    id="resSemester"
                    required
                    value={semester}
                    onChange={(e) => setSemester(e.target.value)}
                    className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                  >
                    {SEMESTERS.map((sem) => (
                      <option key={sem} value={sem}>
                        Semester {sem}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="resType" className="block text-sm font-medium text-slate-700">
                    Resource Type
                  </label>
                  <select
                    id="resType"
                    required
                    value={resourceType}
                    onChange={(e) => setResourceType(e.target.value as ResourceType)}
                    className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                  >
                    {RESOURCE_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="resUrl" className="block text-sm font-medium text-slate-700">
                  Resource URL
                </label>
                <input
                  id="resUrl"
                  type="url"
                  required
                  value={resourceUrl}
                  onChange={(e) => setResourceUrl(e.target.value)}
                  placeholder="https://drive.google.com/..."
                  className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                />
              </div>

              <div>
                <label htmlFor="resDescription" className="block text-sm font-medium text-slate-700">
                  Description <span className="font-normal text-slate-400">(optional)</span>
                </label>
                <textarea
                  id="resDescription"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Brief summary of topics covered..."
                  className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsUploadOpen(false)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-slate-900 px-5 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? 'Submitting...' : 'Submit Resource'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

function TabButton({
  active,
  onClick,
  label,
}: {
  active: boolean
  onClick: () => void
  label: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`border-b-2 px-4 py-2.5 text-sm font-semibold whitespace-nowrap transition ${
        active
          ? 'border-slate-900 text-slate-900'
          : 'border-transparent text-slate-500 hover:text-slate-800'
      }`}
    >
      {label}
    </button>
  )
}
