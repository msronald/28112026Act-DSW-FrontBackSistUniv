import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError, configurarSesionExpirada, olvidarCsrf, request } from './http'

function respuesta(status, body, contentType = 'application/json') {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: new Headers(body !== undefined ? { 'Content-Type': contentType } : {}),
    json: async () => body,
  }
}

const CSRF = { headerName: 'X-XSRF-TOKEN', token: 'tok-1' }

/** Simula el backend: /api/auth/csrf entrega el token y el resto responde con `otra`. */
function backend(otra) {
  return vi.fn(async (url) => (url.endsWith('/api/auth/csrf') ? respuesta(200, CSRF) : otra(url)))
}

describe('request()', () => {
  beforeEach(() => olvidarCsrf())
  afterEach(() => vi.unstubAllGlobals())

  it('envía JSON serializado, con credenciales y token CSRF, y devuelve el cuerpo', async () => {
    const fetchMock = backend(() => respuesta(201, { id: 1 }))
    vi.stubGlobal('fetch', fetchMock)

    const data = await request('/api/estudiantes', { method: 'POST', body: { nombres: 'Ana' } })

    expect(data).toEqual({ id: 1 })
    const [url, opciones] = fetchMock.mock.calls.at(-1)
    expect(url).toMatch(/\/api\/estudiantes$/)
    expect(opciones.method).toBe('POST')
    expect(opciones.credentials).toBe('include')
    expect(opciones.headers['Content-Type']).toBe('application/json')
    expect(opciones.headers['X-XSRF-TOKEN']).toBe('tok-1')
    expect(opciones.body).toBe('{"nombres":"Ana"}')
  })

  it('las consultas GET no piden token CSRF', async () => {
    const fetchMock = backend(() => respuesta(200, []))
    vi.stubGlobal('fetch', fetchMock)
    await request('/api/estudiantes')
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('avisa cuando el backend responde 401 (sesión expirada)', async () => {
    const alExpirar = vi.fn()
    configurarSesionExpirada(alExpirar)
    vi.stubGlobal('fetch', backend(() => respuesta(401, { detail: 'Debe iniciar sesión' }, 'application/problem+json')))
    await expect(request('/api/estudiantes')).rejects.toMatchObject({ status: 401 })
    expect(alExpirar).toHaveBeenCalled()
    configurarSesionExpirada(() => {})
  })

  it('lanza ApiError con detail y errores por campo ante un 400 (fetch no lo hace solo)', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(
      respuesta(400, { detail: 'Revise los campos indicados.', errors: { email: 'inválido' } }, 'application/problem+json'),
    ))

    const error = await request('/x').catch((e) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error.status).toBe(400)
    expect(error.message).toBe('Revise los campos indicados.')
    expect(error.errors).toEqual({ email: 'inválido' })
  })

  it('lanza ApiError genérico ante un 500 sin cuerpo JSON', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(respuesta(500, undefined)))
    await expect(request('/x')).rejects.toMatchObject({ status: 500, message: 'Error HTTP 500' })
  })

  it('devuelve null ante 204 No Content', async () => {
    vi.stubGlobal('fetch', backend(() => respuesta(204, undefined)))
    await expect(request('/x', { method: 'DELETE' })).resolves.toBeNull()
  })

  it('traduce un error de red a un mensaje comprensible', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    await expect(request('/x')).rejects.toMatchObject({ status: 0, message: expect.stringContaining('No se pudo conectar') })
  })
})
