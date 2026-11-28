import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

/**
 * Protege rutas en la interfaz. Es solo una ayuda de navegación:
 * la protección real la hace el backend, que responde 401/403.
 */
export default function ProtectedRoute({ roles, children }) {
  const { usuario, verificando } = useAuth()
  const location = useLocation()

  if (verificando) return <p className="estado contenido">Verificando sesión…</p>
  if (!usuario) return <Navigate to="/login" replace state={{ desde: location.pathname }} />
  if (roles && !roles.includes(usuario.rol)) return <Navigate to="/no-autorizado" replace />
  return children ?? <Outlet />
}
