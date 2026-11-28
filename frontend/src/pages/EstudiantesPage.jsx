import { useEffect, useState } from 'react'
import EstudianteForm from '../components/EstudianteForm'
import EstudiantesList from '../components/EstudiantesList'
import Mensaje from '../components/Mensaje'
import { estudiantesService } from '../services/estudiantesService'

export default function EstudiantesPage() {
  const [estudiantes, setEstudiantes] = useState([])
  const [editando, setEditando] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [eliminandoId, setEliminandoId] = useState(null)
  const [mensaje, setMensaje] = useState(null) // { tipo: 'exito' | 'error', texto }

  useEffect(() => {
    estudiantesService
      .listar()
      .then(setEstudiantes)
      .catch((err) => setMensaje({ tipo: 'error', texto: err.message }))
      .finally(() => setCargando(false))
  }, [])

  async function guardar(datos) {
    setGuardando(true)
    setMensaje(null)
    try {
      if (editando) {
        const actualizado = await estudiantesService.actualizar(editando.id, datos)
        setEstudiantes((lista) => lista.map((e) => (e.id === actualizado.id ? actualizado : e)))
        setEditando(null)
        setMensaje({ tipo: 'exito', texto: 'Estudiante actualizado correctamente.' })
      } else {
        const creado = await estudiantesService.crear(datos)
        setEstudiantes((lista) => [...lista, creado])
        setMensaje({ tipo: 'exito', texto: 'Estudiante registrado correctamente.' })
      }
      return { ok: true }
    } catch (err) {
      setMensaje({ tipo: 'error', texto: err.message })
      return { ok: false, errores: err.errors }
    } finally {
      setGuardando(false)
    }
  }

  async function eliminar(estudiante) {
    if (!window.confirm(`¿Eliminar a ${estudiante.nombres} ${estudiante.apellidos}?`)) return
    setEliminandoId(estudiante.id)
    setMensaje(null)
    try {
      await estudiantesService.eliminar(estudiante.id)
      setEstudiantes((lista) => lista.filter((e) => e.id !== estudiante.id))
      if (editando?.id === estudiante.id) setEditando(null)
      setMensaje({ tipo: 'exito', texto: 'Estudiante eliminado correctamente.' })
    } catch (err) {
      setMensaje({ tipo: 'error', texto: err.message })
    } finally {
      setEliminandoId(null)
    }
  }

  return (
    <section className="pagina">
      <h1>Gestión de estudiantes</h1>
      <Mensaje {...mensaje} onCerrar={() => setMensaje(null)} />
      <div className="columnas">
        <EstudianteForm
          key={editando?.id ?? 'nuevo'}
          estudiante={editando}
          onGuardar={guardar}
          onCancelar={() => setEditando(null)}
          guardando={guardando}
        />
        <div className="tarjeta">
          <h2>Estudiantes registrados</h2>
          <EstudiantesList
            estudiantes={estudiantes}
            cargando={cargando}
            onEditar={setEditando}
            onEliminar={eliminar}
            eliminandoId={eliminandoId}
          />
        </div>
      </div>
    </section>
  )
}
