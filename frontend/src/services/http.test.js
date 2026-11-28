import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError, request } from './http'

function respuesta(status, body, contentType = 'application/json') {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: new Headers(body !== undefined ? { 'Content-Type': contentType } : {}),
    json: async () => body,
  }
}

describe('request()', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('envía JSON serializado, con credenciales, y devuelve el cuerpo', async () => {
    const fetchMock = vi.fn().mockResolvedValue(respuesta(201, { id: 1 }))
    vi.stubGlobal('fetch', fetchMock)

    const data = await request('/api/estudiantes', { method: 'POST', body: { nombres: 'Ana' } })

    expect(data).toEqual({ id: 1 })
    const [url, opciones] = fetchMock.mock.calls[0]
    expect(url).toMatch(/\/api\/estudiantes$/)
    expect(opciones.method).toBe('POST')
    expect(opciones.credentials).toBe('include')
    expect(opciones.headers['Content-Type']).toBe('application/json')
    expect(opciones.body).toBe('{"nombres":"Ana"}')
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
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(respuesta(204, undefined)))
    await expect(request('/x', { method: 'DELETE' })).resolves.toBeNull()
  })

  it('traduce un error de red a un mensaje comprensible', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    await expect(request('/x')).rejects.toMatchObject({ status: 0, message: expect.stringContaining('No se pudo conectar') })
  })
})
