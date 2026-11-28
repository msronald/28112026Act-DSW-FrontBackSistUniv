import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const MENU = {
  ADMIN: [
    { to: '/admin/estudiantes', texto: 'Estudiantes' },
    { to: '/admin/docentes', texto: 'Docentes' },
    { to: '/admin/cursos', texto: 'Cursos' },
  ],
  DOCENTE: [{ to: '/docente', texto: 'Mis cursos' }],
  ESTUDIANTE: [{ to: '/estudiante', texto: 'Mis cursos y notas' }],
}

export default function Layout() {
  const { usuario, logout } = useAuth()
  const navigate = useNavigate()

  async function salir() {
    await logout().catch(() => {})
    navigate('/login', { replace: true })
  }

  return (
    <>
      <header className="barra">
        <span className="marca">Sistema Universitario</span>
        <nav>
          {(MENU[usuario.rol] ?? []).map((item) => (
            <NavLink key={item.to} to={item.to} className={({ isActive }) => (isActive ? 'activo' : undefined)}>
              {item.texto}
            </NavLink>
          ))}
        </nav>
        <div className="usuario">
          <span>
            {usuario.nombre} ({usuario.rol.toLowerCase()})
          </span>
          <button type="button" className="btn btn-chico" onClick={salir}>
            Cerrar sesión
          </button>
        </div>
      </header>
      <main className="contenido">
        <Outlet />
      </main>
    </>
  )
}
