interface ApiErrorBody {
  status?: number
  error?: string
  message?: string
  fieldErrors?: Record<string, string>
}

export class ApiError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

function formatErrorMessage(body: ApiErrorBody | null, fallbackStatus: number): string {
  if (!body) {
    return `Request failed with HTTP ${fallbackStatus}`
  }

  const baseMessage = body.message?.trim() || body.error?.trim() || `Request failed with HTTP ${fallbackStatus}`

  if (body.fieldErrors && Object.keys(body.fieldErrors).length > 0) {
    const details = Object.entries(body.fieldErrors)
      .map(([field, msg]) => `${field}: ${msg}`)
      .join(' · ')
    return `${baseMessage} (${details})`
  }

  return baseMessage
}

export async function apiFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  const baseUrl = (import.meta.env.VITE_API_BASE_URL ?? '').trim().replace(/\/+$/, '')
  const normalizedPath = url.startsWith('/') ? url : `/${url}`
  const requestUrl = `${baseUrl}${normalizedPath}`

  const headers = new Headers(options.headers)

  if (
    options.body !== undefined &&
    !(options.body instanceof FormData) &&
    !headers.has('Content-Type')
  ) {
    headers.set('Content-Type', 'application/json')
  }

  let response: Response
  try {
    response = await fetch(requestUrl, {
      ...options,
      credentials: 'include',
      headers,
    })
  } catch {
    throw new ApiError(
      'Unable to reach the server. Please verify the backend is running and try again.',
      0,
    )
  }

  const rawText = await response.text()
  let parsedBody: unknown = null

  if (rawText) {
    try {
      parsedBody = JSON.parse(rawText)
    } catch {
      parsedBody = null
    }
  }

  if (!response.ok) {
    const errorBody =
      parsedBody && typeof parsedBody === 'object' ? (parsedBody as ApiErrorBody) : null
    throw new ApiError(formatErrorMessage(errorBody, response.status), response.status)
  }

  if (response.status === 204 || !rawText) {
    return undefined as T
  }

  return parsedBody as T
}
