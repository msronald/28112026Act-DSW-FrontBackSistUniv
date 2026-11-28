import { useEffect, useState } from 'react'
import EstudianteForm from '../../components/EstudianteForm'
import EstudiantesList from '../../components/EstudiantesList'
import Mensaje from '../../components/Mensaje'
import { docentesService } from '../../services/docentesService'

/** Gestión de docentes (rol administrador). Reutiliza el formulario y la lista de personas. */
export default function DocentesPage() {
  const [docentes, setDocentes] = useState([])
  const [editando, setEditando] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [eliminandoId, setEliminandoId] = useState(null)
  const [mensaje, setMensaje] = useState(null)

  useEffect(() => {
    docentesService
      .listar()
      .then(setDocentes)
      .catch((err) => setMensaje({ tipo: 'error', texto: err.message }))
      .finally(() => setCargando(false))
  }, [])

  async function guardar(datos) {
    setGuardando(true)
    setMensaje(null)
    try {
      if (editando) {
        const actualizado = await docentesService.actualizar(editando.id, datos)
        setDocentes((l) => l.map((d) => (d.id === actualizado.id ? actualizado : d)))
        setEditando(null)
        setMensaje({ tipo: 'exito', texto: 'Docente actualizado correctamente.' })
      } else {
        const creado = await docentesService.crear(datos)
        setDocentes((l) => [...l, creado])
        setMensaje({ tipo: 'exito', texto: 'Docente registrado correctamente.' })
      }
      return { ok: true }
    } catch (err) {
      setMensaje({ tipo: 'error', texto: err.message })
      return { ok: false, errores: err.errors }
    } finally {
      setGuardando(false)
    }
  }

  async function eliminar(docente) {
    if (!window.confirm(`¿Eliminar a ${docente.nombres} ${docente.apellidos}? Sus cursos quedarán sin docente.`)) return
    setEliminandoId(docente.id)
    setMensaje(null)
    try {
      await docentesService.eliminar(docente.id)
      setDocentes((l) => l.filter((d) => d.id !== docente.id))
      setMensaje({ tipo: 'exito', texto: 'Docente eliminado correctamente.' })
    } catch (err) {
      setMensaje({ tipo: 'error', texto: err.message })
    } finally {
      setEliminandoId(null)
    }
  }

  return (
    <section className="pagina">
      <h1>Gestión de docentes</h1>
      <Mensaje {...mensaje} onCerrar={() => setMensaje(null)} />
      <div className="columnas">
        <EstudianteForm
          key={editando?.id ?? 'nuevo'}
          entidad="docente"
          estudiante={editando}
          onGuardar={guardar}
          onCancelar={() => setEditando(null)}
          guardando={guardando}
        />
        <div className="tarjeta">
          <h2>Docentes registrados ({docentes.length})</h2>
          <EstudiantesList
            entidad="docentes"
            estudiantes={docentes}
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
