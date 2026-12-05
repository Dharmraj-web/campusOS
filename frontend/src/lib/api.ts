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

function fallbackMessageForStatus(status: number): string {
  if (status === 401) {
    return 'Unauthorized (HTTP 401): Authentication is required. Please sign in.'
  }
  if (status === 403) {
    return 'Forbidden (HTTP 403): You do not have permission to perform this action.'
  }
  if (status === 404) {
    return 'Not Found (HTTP 404): The requested API endpoint could not be found.'
  }
  if (status >= 500) {
    return `Server error (HTTP ${status}): The backend failed to process the request.`
  }
  return `Request failed with HTTP ${status}`
}

function formatErrorMessage(body: ApiErrorBody | null, fallbackStatus: number): string {
  if (!body) {
    return fallbackMessageForStatus(fallbackStatus)
  }

  const baseMessage =
    body.message?.trim() || body.error?.trim() || fallbackMessageForStatus(fallbackStatus)

  if (body.fieldErrors && Object.keys(body.fieldErrors).length > 0) {
    const details = Object.entries(body.fieldErrors)
      .map(([field, msg]) => `${field}: ${msg}`)
      .join(' · ')
    return `${baseMessage} (${details})`
  }

  return baseMessage
}

export async function apiFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  const rawBaseUrl = (import.meta.env.VITE_API_BASE_URL ?? '').trim().replace(/\/+$/, '')
  const normalizedPath = url.startsWith('/') ? url : `/${url}`
  const baseUrl =
    rawBaseUrl.endsWith('/api/v1') && normalizedPath.startsWith('/api/v1/')
      ? rawBaseUrl.slice(0, -'/api/v1'.length)
      : rawBaseUrl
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
      'Unable to reach the server (network or CORS failure). Please verify the backend is running and try again.',
      0,
    )
  }

  const rawText = await response.text()
  let parsedBody: unknown = null
  let isValidJson = !rawText

  if (rawText) {
    try {
      parsedBody = JSON.parse(rawText)
      isValidJson = true
    } catch {
      parsedBody = null
      isValidJson = false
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

  if (!isValidJson) {
    throw new ApiError(
      'Received an invalid non-JSON response from the server. Verify VITE_API_BASE_URL points to the backend API.',
      response.status,
    )
  }

  return parsedBody as T
}
