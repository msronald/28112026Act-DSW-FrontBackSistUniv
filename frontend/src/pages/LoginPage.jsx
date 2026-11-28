import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import Mensaje from '../components/Mensaje'
import { inicioSegunRol, useAuth } from '../context/AuthContext'

export default function LoginPage() {
  const { usuario, verificando, login, aviso } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [credenciales, setCredenciales] = useState({ username: '', password: '' })
  const [error, setError] = useState(null)
  const [enviando, setEnviando] = useState(false)

  if (verificando) return <p className="estado contenido">Verificando sesión…</p>
  if (usuario) return <Navigate to={inicioSegunRol(usuario.rol)} replace />

  function cambiar(e) {
    setCredenciales((c) => ({ ...c, [e.target.name]: e.target.value }))
  }

  async function enviar(e) {
    e.preventDefault()
    if (!credenciales.username.trim() || !credenciales.password) {
      setError('Ingrese usuario y contraseña.')
      return
    }
    setEnviando(true)
    setError(null)
    try {
      const u = await login(credenciales.username.trim(), credenciales.password)
      navigate(location.state?.desde ?? inicioSegunRol(u.rol), { replace: true })
    } catch (err) {
      setError(err.message)
      setEnviando(false)
    }
  }

  return (
    <main className="contenido">
      <form className="tarjeta login" onSubmit={enviar} noValidate>
        <h1>Iniciar sesión</h1>
        <Mensaje tipo="error" texto={error ?? aviso} />
        <div className="campo">
          <label htmlFor="username">Usuario</label>
          <input id="username" name="username" autoComplete="username" value={credenciales.username} onChange={cambiar} />
        </div>
        <div className="campo">
          <label htmlFor="password">Contraseña</label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            value={credenciales.password}
            onChange={cambiar}
          />
        </div>
        <button type="submit" className="btn btn-primario" disabled={enviando}>
          {enviando ? 'Ingresando…' : 'Ingresar'}
        </button>
        {import.meta.env.DEV && (
          <p className="credenciales">
            Usuarios de prueba: admin, docente1, docente2, estudiante1, estudiante2 (contraseña configurada en el
            backend, por defecto Demo1234).
          </p>
        )}
      </form>
    </main>
  )
}
