import { Link } from 'react-router-dom'
import { inicioSegunRol, useAuth } from '../context/AuthContext'

export default function NoAutorizadoPage() {
  const { usuario } = useAuth()
  return (
    <section className="tarjeta">
      <h1>Acceso no autorizado</h1>
      <p>Su rol ({usuario.rol.toLowerCase()}) no tiene permiso para ver esta página.</p>
      <Link to={inicioSegunRol(usuario.rol)}>Volver a mi inicio</Link>
    </section>
  )
}
