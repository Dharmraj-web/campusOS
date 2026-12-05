import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { apiFetch } from '../lib/api'
import type { DashboardSummary } from '../types/dashboard'

interface KpiCardItem {
  label: string
  value: number
  description: string
  to: string
  accentClass: string
}

export default function DashboardPage() {
  const { user } = useAuth()
  const [summary, setSummary] = useState<DashboardSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true

    async function loadSummary() {
      try {
        const data = await apiFetch<DashboardSummary>('/api/v1/dashboard')
        if (active) {
          setSummary(data)
          setError(null)
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : 'Failed to load dashboard summary',
          )
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    void loadSummary()
    return () => {
      active = false
    }
  }, [])

  if (!user) {
    return null
  }

  const isReviewer = user.role === 'FACULTY' || user.role === 'ADMIN'

  const kpiCards: KpiCardItem[] = summary
    ? [
        {
          label: 'Approved Resources',
          value: summary.approvedResourcesCount,
          description: 'Published notes, papers, and syllabi',
          to: '/resources',
          accentClass: 'bg-slate-900 text-white',
        },
        {
          label: 'My Uploads',
          value: summary.myResourcesCount,
          description: 'Academic materials submitted by you',
          to: '/resources',
          accentClass: 'bg-slate-100 text-slate-800',
        },
        {
          label: 'Events & Notices',
          value: summary.totalEventsCount,
          description: 'Campus announcements and schedules',
          to: '/events',
          accentClass: 'bg-indigo-50 text-indigo-700',
        },
        ...(isReviewer
          ? [
              {
                label: 'Pending Reviews',
                value: summary.pendingResourcesCount,
                description: 'Student uploads awaiting moderation',
                to: '/resources',
                accentClass: 'bg-amber-50 text-amber-700',
              },
            ]
          : []),
        ...(user.role === 'ADMIN' && summary.totalFacultyCount !== null
          ? [
              {
                label: 'Active Faculty',
                value: summary.totalFacultyCount,
                description: 'Provisioned faculty accounts',
                to: '/admin/faculty',
                accentClass: 'bg-emerald-50 text-emerald-700',
              },
            ]
          : []),
      ]
    : []

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 md:p-8 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Overview
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
          Welcome back, {user.fullName}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Signed in as <span className="font-medium text-slate-700">{user.email}</span>
          {user.departmentName ? ` · ${user.departmentName}` : ''}.
        </p>
      </section>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
        >
          {error}
        </div>
      )}

      {loading ? (
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <div className="h-3 w-28 rounded bg-slate-200" />
              <div className="mt-4 h-7 w-14 rounded bg-slate-200" />
              <div className="mt-3 h-3 w-40 rounded bg-slate-100" />
            </div>
          ))}
        </section>
      ) : (
        summary && (
          <section
            aria-label="Key metrics"
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
          >
            {kpiCards.map((card) => (
              <Link
                key={card.label}
                to={card.to}
                className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-slate-300 hover:shadow-md"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-semibold text-slate-600 group-hover:text-slate-900">
                    {card.label}
                  </span>
                  <span
                    className={`inline-flex items-center rounded-lg px-2 py-0.5 text-xs font-semibold ${card.accentClass}`}
                  >
                    View
                  </span>
                </div>
                <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
                  {card.value}
                </p>
                <p className="mt-1 text-xs text-slate-500">{card.description}</p>
              </Link>
            ))}
          </section>
        )
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900">Quick Actions</h2>
        <p className="mt-1 text-sm text-slate-500">
          Jump directly to CampusOS modules available for your role.
        </p>

        <div className="mt-4 flex flex-wrap gap-3">
          <Link
            to="/resources"
            className="inline-flex items-center rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            Browse Resources
          </Link>
          <Link
            to="/events"
            className="inline-flex items-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            Events &amp; Notices
          </Link>
          {user.role === 'ADMIN' && (
            <Link
              to="/admin/faculty"
              className="inline-flex items-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
            >
              Manage Faculty
            </Link>
          )}
        </div>
      </section>
    </div>
  )
}
