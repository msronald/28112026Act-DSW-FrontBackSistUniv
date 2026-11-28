import { olvidarCsrf, request } from './http'

export const authService = {
  async login(username, password) {
    const usuario = await request('/api/auth/login', { method: 'POST', body: { username, password } })
    olvidarCsrf() // tras autenticarse se usa un token nuevo
    return usuario
  },
  /** Devuelve el usuario de la sesión actual o null si no hay sesión. */
  async usuarioActual() {
    try {
      return await request('/api/auth/me')
    } catch (err) {
      if (err.status === 401) return null
      throw err
    }
  },
  async logout() {
    try {
      await request('/api/auth/logout', { method: 'POST' })
    } finally {
      olvidarCsrf()
    }
  },
}
