// Cliente HTTP centralizado. Todas las llamadas a la API pasan por aquí.

// En desarrollo la API corre en otro origen (puerto 8080); en producción el
// frontend se sirve desde el mismo backend, así que se usan rutas relativas.
const API_URL = import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? 'http://localhost:8080' : '')

const METODOS_QUE_MODIFICAN = ['POST', 'PUT', 'PATCH', 'DELETE']

/** Error con la información que devuelve la API (formato ProblemDetail). */
export class ApiError extends Error {
  constructor(message, status, errors = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.errors = errors
  }
}

// Token CSRF en memoria (no en localStorage). Se pide al backend cuando hace falta.
let csrf = null
let alPerderSesion = () => {}

/** Permite que el contexto de autenticación reaccione cuando la sesión expira (401). */
export function configurarSesionExpirada(callback) {
  alPerderSesion = callback
}

export function olvidarCsrf() {
  csrf = null
}

async function obtenerCsrf() {
  if (!csrf) {
    const datos = await ejecutar('/api/auth/csrf', { method: 'GET' })
    csrf = { headerName: datos.headerName, token: datos.token }
  }
  return csrf
}

async function ejecutar(path, { method = 'GET', body, csrfToken } = {}) {
  const headers = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (csrfToken) headers[csrfToken.headerName] = csrfToken.token

  let response
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      credentials: 'include', // envía la cookie de sesión (JSESSIONID) al backend
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    // fetch() solo lanza excepción cuando no hay respuesta (servidor caído, red, CORS).
    throw new ApiError('No se pudo conectar con el servidor. Verifique que el backend esté en ejecución.', 0)
  }

  if (response.status === 204) return null

  const esJson = (response.headers.get('Content-Type') ?? '').includes('json')
  const data = esJson ? await response.json().catch(() => null) : null

  // fetch() NO lanza excepción ante 4xx/5xx: hay que revisar response.ok.
  if (!response.ok) {
    throw new ApiError(data?.detail ?? `Error HTTP ${response.status}`, response.status, data?.errors ?? {})
  }
  return data
}

export async function request(path, opciones = {}) {
  const method = (opciones.method ?? 'GET').toUpperCase()
  const modifica = METODOS_QUE_MODIFICAN.includes(method)
  try {
    const csrfToken = modifica ? await obtenerCsrf() : undefined
    return await ejecutar(path, { ...opciones, method, csrfToken })
  } catch (err) {
    if (modifica && err.status === 403 && csrf) {
      // El token pudo cambiar (nueva sesión): se pide otro y se reintenta una sola vez.
      olvidarCsrf()
      return ejecutar(path, { ...opciones, method, csrfToken: await obtenerCsrf() }).catch(manejar401)
    }
    return manejar401(err)
  }
}

function manejar401(err) {
  if (err.status === 401) alPerderSesion()
  throw err
}
