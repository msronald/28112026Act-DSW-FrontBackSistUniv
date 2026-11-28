import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { authService } from '../services/authService'
import { configurarSesionExpirada } from '../services/http'

const AuthContext = createContext(null)

/**
 * Estado de autenticación compartido con toda la aplicación (Context API).
 * La fuente de verdad es la sesión del servidor: al cargar se consulta /api/auth/me
 * y no se guarda nada en localStorage.
 */
export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null)
  const [verificando, setVerificando] = useState(true)
  const [aviso, setAviso] = useState(null)
  const usuarioRef = useRef(null)

  useEffect(() => {
    usuarioRef.current = usuario
  }, [usuario])

  useEffect(() => {
    // Si el backend responde 401 estando "logueados", la sesión expiró o fue invalidada.
    configurarSesionExpirada(() => {
      if (usuarioRef.current) {
        setAviso('Su sesión expiró. Inicie sesión nuevamente.')
        setUsuario(null)
      }
    })
    authService
      .usuarioActual()
      .then(setUsuario)
      .catch(() => setUsuario(null))
      .finally(() => setVerificando(false))
  }, [])

  const login = useCallback(async (username, password) => {
    const u = await authService.login(username, password)
    setAviso(null)
    setUsuario(u)
    return u
  }, [])

  const logout = useCallback(async () => {
    try {
      await authService.logout()
    } finally {
      setUsuario(null)
    }
  }, [])

  const valor = useMemo(
    () => ({ usuario, verificando, aviso, login, logout }),
    [usuario, verificando, aviso, login, logout],
  )
  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>')
  return ctx
}

export function inicioSegunRol(rol) {
  return { ADMIN: '/admin/estudiantes', DOCENTE: '/docente', ESTUDIANTE: '/estudiante' }[rol] ?? '/login'
}
