import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { apiFetch } from '../lib/api'
import type { Department, User } from '../types/auth'

export default function AdminFacultyPage() {
  const [facultyList, setFacultyList] = useState<User[]>([])
  const [departments, setDepartments] = useState<Department[]>([])
  const [loadingData, setLoadingData] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [departmentId, setDepartmentId] = useState('')

  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [formSuccess, setFormSuccess] = useState<string | null>(null)

  const fetchFaculty = useCallback(async () => {
    const users = await apiFetch<User[]>('/api/v1/users?role=FACULTY')
    setFacultyList(users)
  }, [])

  useEffect(() => {
    let active = true

    async function loadInitialData() {
      try {
        const [users, deptList] = await Promise.all([
          apiFetch<User[]>('/api/v1/users?role=FACULTY'),
          apiFetch<Department[]>('/api/v1/departments'),
        ])
        if (active) {
          setFacultyList(users)
          setDepartments(deptList)
          setLoadError(null)
        }
      } catch (err) {
        if (active) {
          setLoadError(
            err instanceof Error ? err.message : 'Failed to load faculty management data',
          )
        }
      } finally {
        if (active) {
          setLoadingData(false)
        }
      }
    }

    void loadInitialData()
    return () => {
      active = false
    }
  }, [])

  async function handleProvisionFaculty(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)
    setFormSuccess(null)

    if (!departmentId) {
      setFormError('Please select a department')
      return
    }

    setSubmitting(true)
    try {
      const created = await apiFetch<User>('/api/v1/auth/faculty', {
        method: 'POST',
        body: JSON.stringify({
          fullName,
          email,
          password,
          departmentId: Number(departmentId),
        }),
      })

      setFullName('')
      setEmail('')
      setPassword('')
      setDepartmentId('')
      setFormSuccess(`Faculty account created for ${created.fullName} (${created.email}).`)
      await fetchFaculty()
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to provision faculty account',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Administration
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
          Faculty Management
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Provision faculty accounts and inspect department assignments.
        </p>
      </div>

      {loadError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
        >
          {loadError}
        </div>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900">
          Provision Faculty Account
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Create a new faculty login with a temporary password.
        </p>

        {formError && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
          >
            {formError}
          </div>
        )}

        {formSuccess && (
          <div
            role="status"
            className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700"
          >
            {formSuccess}
          </div>
        )}

        <form onSubmit={handleProvisionFaculty} className="mt-5 grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="facultyFullName" className="block text-sm font-medium text-slate-700">
              Full Name
            </label>
            <input
              id="facultyFullName"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Dr. Meera Kulkarni"
              className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
            />
          </div>

          <div>
            <label htmlFor="facultyEmail" className="block text-sm font-medium text-slate-700">
              Email Address
            </label>
            <input
              id="facultyEmail"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="meera.k@campusos.edu"
              className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
            />
          </div>

          <div>
            <label htmlFor="facultyPassword" className="block text-sm font-medium text-slate-700">
              Temporary Password
            </label>
            <input
              id="facultyPassword"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
            />
          </div>

          <div>
            <label htmlFor="facultyDepartment" className="block text-sm font-medium text-slate-700">
              Department
            </label>
            <select
              id="facultyDepartment"
              required
              disabled={loadingData}
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value)}
              className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900 disabled:bg-slate-50 disabled:text-slate-400"
            >
              <option value="">
                {loadingData ? 'Loading departments...' : 'Select a department'}
              </option>
              {departments.map((dept) => (
                <option key={dept.id} value={dept.id}>
                  {dept.name} ({dept.code})
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2 flex justify-end pt-1">
            <button
              type="submit"
              disabled={submitting || loadingData}
              className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? 'Provisioning...' : 'Provision Faculty Account'}
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="border-b border-slate-200 px-6 py-4 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">
            Faculty Directory
          </h2>
          <span className="text-xs font-medium text-slate-500">
            {facultyList.length} {facultyList.length === 1 ? 'member' : 'members'}
          </span>
        </div>

        {loadingData ? (
          <div className="p-6 text-sm text-slate-500">Loading faculty accounts...</div>
        ) : facultyList.length === 0 ? (
          <div className="p-6 text-sm text-slate-500">
            No faculty accounts have been provisioned yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-3">Full Name</th>
                  <th className="px-6 py-3">Email</th>
                  <th className="px-6 py-3">Department</th>
                  <th className="px-6 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {facultyList.map((member) => (
                  <tr key={member.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-3.5 font-medium text-slate-900">
                      {member.fullName}
                    </td>
                    <td className="px-6 py-3.5 text-slate-600">{member.email}</td>
                    <td className="px-6 py-3.5 text-slate-600">
                      {member.departmentName ?? '—'}
                    </td>
                    <td className="px-6 py-3.5">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                          member.isActive
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                            : 'border-slate-200 bg-slate-100 text-slate-600'
                        }`}
                      >
                        {member.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
