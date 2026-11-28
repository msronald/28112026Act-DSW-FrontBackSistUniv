import { useState } from 'react'

const VACIO = { nombres: '', apellidos: '', email: '' }
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function validar({ nombres, apellidos, email }) {
  const errores = {}
  if (!nombres.trim()) errores.nombres = 'Los nombres son obligatorios'
  if (!apellidos.trim()) errores.apellidos = 'Los apellidos son obligatorios'
  if (!email.trim()) errores.email = 'El email es obligatorio'
  else if (!EMAIL_RE.test(email.trim())) errores.email = 'El email no tiene un formato válido'
  return errores
}

/**
 * Formulario controlado para registrar o editar un estudiante (o un docente: mismos campos).
 * El padre lo vuelve a montar (prop key) cuando cambia el estudiante en edición.
 */
export default function EstudianteForm({ estudiante, onGuardar, onCancelar, guardando, entidad = 'estudiante' }) {
  const editando = Boolean(estudiante)
  const [valores, setValores] = useState(
    estudiante
      ? { nombres: estudiante.nombres, apellidos: estudiante.apellidos, email: estudiante.email }
      : VACIO,
  )
  const [errores, setErrores] = useState({})

  function cambiar(e) {
    const { name, value } = e.target
    setValores((v) => ({ ...v, [name]: value }))
    setErrores((er) => ({ ...er, [name]: undefined }))
  }

  async function enviar(e) {
    e.preventDefault()
    const encontrados = validar(valores)
    setErrores(encontrados)
    if (Object.keys(encontrados).length > 0) return

    const resultado = await onGuardar(valores)
    if (resultado?.ok) {
      if (!editando) setValores(VACIO)
    } else if (resultado?.errores) {
      setErrores(resultado.errores) // errores de validación devueltos por el backend
    }
  }

  return (
    <form className="tarjeta formulario" onSubmit={enviar} noValidate>
      <h2>{editando ? `Editar ${entidad}` : `Registrar ${entidad}`}</h2>
      {['nombres', 'apellidos', 'email'].map((campo) => (
        <div className="campo" key={campo}>
          <label htmlFor={campo}>{campo[0].toUpperCase() + campo.slice(1)}</label>
          <input
            id={campo}
            name={campo}
            type={campo === 'email' ? 'email' : 'text'}
            value={valores[campo]}
            onChange={cambiar}
            aria-invalid={Boolean(errores[campo])}
            disabled={guardando}
          />
          {errores[campo] && <small className="error-campo">{errores[campo]}</small>}
        </div>
      ))}
      <div className="acciones">
        <button type="submit" className="btn btn-primario" disabled={guardando}>
          {guardando ? 'Guardando…' : editando ? 'Guardar cambios' : 'Registrar'}
        </button>
        {editando && (
          <button type="button" className="btn" onClick={onCancelar} disabled={guardando}>
            Cancelar
          </button>
        )}
      </div>
    </form>
  )
}
