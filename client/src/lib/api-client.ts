/**
 * API client for Membership Management SaaS.
 * Base URL: {API_ORIGIN}/api/v1
 * Sends JWT in Authorization header; call setAuthToken from auth context.
 */

import type { ValidationError } from '../types/api'

const BASE_URL = import.meta.env.VITE_API_ORIGIN
  ? `${import.meta.env.VITE_API_ORIGIN}`
  : ''

let accessToken: string | null = null

export function setAuthToken(token: string | null) {
  accessToken = token
}

export function getAuthToken() {
  return accessToken
}

export class ApiError extends Error {
  status: number
  body?: unknown
  constructor(message: string, status: number, body?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.body = body
  }
}

export function isValidationError(body: unknown): body is ValidationError {
  return (
    typeof body === 'object' &&
    body !== null &&
    'error' in body &&
    (body as ValidationError).error === 'Validation failed'
  )
}

export type ApiRequestOptions = Omit<RequestInit, 'body'> & { body?: object }

/** Shared request with base URL, JSON body, and optional Bearer token. */
export async function request<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const { body, ...rest } = options
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(rest.headers as Record<string, string>),
  }
  if (accessToken) {
    (headers as Record<string, string>)['Authorization'] = `Bearer ${accessToken}`
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    ...rest,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })

  const text = await res.text()
  let data: unknown = null
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    // leave data null
  }

  if (!res.ok) {
    throw new ApiError(
      (data as { message?: string })?.message ?? res.statusText,
      res.status,
      data
    )
  }

  return data as T
}

