// Cliente HTTP centralizado. Todas las llamadas a la API pasan por aquí.

// En desarrollo la API corre en otro origen (puerto 8080); en producción el
// frontend se sirve desde el mismo backend, así que se usan rutas relativas.
const API_URL = import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? 'http://localhost:8080' : '')

/** Error con la información que devuelve la API (formato ProblemDetail). */
export class ApiError extends Error {
  constructor(message, status, errors = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.errors = errors
  }
}

export async function request(path, { method = 'GET', body } = {}) {
  const headers = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  let response
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      credentials: 'include', // envía la cookie de sesión al backend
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
