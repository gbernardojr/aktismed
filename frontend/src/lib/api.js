import { supabase } from './supabase'

const baseUrl = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '')

export class ApiError extends Error {
  constructor(message, status, details) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.details = details
  }
}

async function request(path, options = {}) {
  const { data } = await supabase.auth.getSession()
  const headers = new Headers(options.headers)
  headers.set('Accept', 'application/json')

  if (data.session?.access_token) {
    headers.set('Authorization', `Bearer ${data.session.access_token}`)
  }

  const clinicaId = localStorage.getItem('aktismed.clinicaId')
  if (clinicaId) headers.set('X-Clinica-Id', clinicaId)

  if (options.body !== undefined && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json')
    options.body = JSON.stringify(options.body)
  }

  let response
  try {
    response = await fetch(`${baseUrl}${path}`, { ...options, headers })
  } catch {
    throw new ApiError('Não foi possível conectar à API. Verifique se o servidor está disponível.', 0)
  }

  const text = await response.text()
  let payload = null
  if (text) {
    try {
      payload = JSON.parse(text)
    } catch {
      payload = null
    }
  }

  if (!response.ok) {
    const validation = payload?.errors
      ? Object.values(payload.errors).flat().join(' ')
      : null
    const fallback = response.status === 401
      ? 'Sua sessão expirou. Entre novamente para continuar.'
      : response.status === 403
        ? 'Você não tem permissão para realizar esta operação.'
        : response.status >= 500
          ? 'O serviço está temporariamente indisponível. Tente novamente.'
          : 'Não foi possível concluir a operação.'
    throw new ApiError(validation || payload?.detail || payload?.title || fallback, response.status, payload)
  }

  return payload
}

export const api = {
  get: (path, params) => {
    const query = params ? `?${new URLSearchParams(params)}` : ''
    return request(`${path}${query}`)
  },
  post: (path, body) => request(path, { method: 'POST', body }),
  put: (path, body) => request(path, { method: 'PUT', body }),
  patch: (path, body) => request(path, { method: 'PATCH', body }),
  delete: (path) => request(path, { method: 'DELETE' }),
}
