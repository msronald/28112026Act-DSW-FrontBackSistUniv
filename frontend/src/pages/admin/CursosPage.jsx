import { useCallback, useEffect, useState } from 'react'
import Mensaje from '../../components/Mensaje'
import { cursosService } from '../../services/cursosService'
import { docentesService } from '../../services/docentesService'
import { estudiantesService } from '../../services/estudiantesService'

const VACIO = { nombre: '', docenteId: '' }

/** Gestión de cursos, asignación de docente y matrículas (rol administrador). */
export default function CursosPage() {
  const [cursos, setCursos] = useState([])
  const [docentes, setDocentes] = useState([])
  const [estudiantes, setEstudiantes] = useState([])
  const [form, setForm] = useState(VACIO)
  const [editandoId, setEditandoId] = useState(null)
  const [seleccionado, setSeleccionado] = useState(null)
  const [matriculas, setMatriculas] = useState([])
  const [estudianteId, setEstudianteId] = useState('')
  const [cargando, setCargando] = useState(true)
  const [ocupado, setOcupado] = useState(false)
  const [mensaje, setMensaje] = useState(null)

  useEffect(() => {
    Promise.all([cursosService.listar(), docentesService.listar(), estudiantesService.listar()])
      .then(([c, d, e]) => {
        setCursos(c)
        setDocentes(d)
        setEstudiantes(e)
      })
      .catch((err) => setMensaje({ tipo: 'error', texto: err.message }))
      .finally(() => setCargando(false))
  }, [])

  const cargarMatriculas = useCallback(async (curso) => {
    setSeleccionado(curso)
    setEstudianteId('')
    try {
      setMatriculas(await cursosService.matriculas(curso.id))
    } catch (err) {
      setMensaje({ tipo: 'error', texto: err.message })
    }
  }, [])

  async function ejecutar(accion, exito) {
    setOcupado(true)
    setMensaje(null)
    try {
      await accion()
      setMensaje({ tipo: 'exito', texto: exito })
    } catch (err) {
      setMensaje({ tipo: 'error', texto: err.message })
    } finally {
      setOcupado(false)
    }
  }

  function guardar(e) {
    e.preventDefault()
    if (!form.nombre.trim()) {
      setMensaje({ tipo: 'error', texto: 'El nombre del curso es obligatorio.' })
      return
    }
    const datos = { nombre: form.nombre.trim(), docenteId: form.docenteId ? Number(form.docenteId) : null }
    ejecutar(async () => {
      if (editandoId) {
        const actualizado = await cursosService.actualizar(editandoId, datos)
        setCursos((l) => l.map((c) => (c.id === actualizado.id ? actualizado : c)))
      } else {
        const creado = await cursosService.crear(datos)
        setCursos((l) => [...l, creado])
      }
      setForm(VACIO)
      setEditandoId(null)
    }, editandoId ? 'Curso actualizado correctamente.' : 'Curso registrado correctamente.')
  }

  function editar(curso) {
    setEditandoId(curso.id)
    setForm({ nombre: curso.nombre, docenteId: curso.docenteId ?? '' })
  }

  function eliminar(curso) {
    if (!window.confirm(`¿Eliminar el curso ${curso.nombre}? Se eliminarán sus matrículas y notas.`)) return
    ejecutar(async () => {
      await cursosService.eliminar(curso.id)
      setCursos((l) => l.filter((c) => c.id !== curso.id))
      if (seleccionado?.id === curso.id) setSeleccionado(null)
    }, 'Curso eliminado correctamente.')
  }

  function matricular(e) {
    e.preventDefault()
    if (!estudianteId) return
    ejecutar(async () => {
      const m = await cursosService.matricular(seleccionado.id, Number(estudianteId))
      setMatriculas((l) => [...l, m])
      setEstudianteId('')
    }, 'Estudiante matriculado correctamente.')
  }

  function retirar(m) {
    ejecutar(async () => {
      await cursosService.retirar(seleccionado.id, m.id)
      setMatriculas((l) => l.filter((x) => x.id !== m.id))
    }, 'Matrícula retirada.')
  }

  const disponibles = estudiantes.filter((e) => !matriculas.some((m) => m.estudianteId === e.id))

  return (
    <section className="pagina">
      <h1>Gestión de cursos</h1>
      <Mensaje {...mensaje} onCerrar={() => setMensaje(null)} />
      <div className="columnas">
        <form className="tarjeta formulario" onSubmit={guardar} noValidate>
          <h2>{editandoId ? 'Editar curso' : 'Registrar curso'}</h2>
          <div className="campo">
            <label htmlFor="nombre">Nombre</label>
            <input id="nombre" value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} />
          </div>
          <div className="campo">
            <label htmlFor="docente">Docente</label>
            <select id="docente" value={form.docenteId} onChange={(e) => setForm({ ...form, docenteId: e.target.value })}>
              <option value="">— Sin asignar —</option>
              {docentes.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.apellidos}, {d.nombres}
                </option>
              ))}
            </select>
          </div>
          <div className="acciones">
            <button type="submit" className="btn btn-primario" disabled={ocupado}>
              {editandoId ? 'Guardar cambios' : 'Registrar'}
            </button>
            {editandoId && (
              <button type="button" className="btn" onClick={() => { setEditandoId(null); setForm(VACIO) }}>
                Cancelar
              </button>
            )}
          </div>
        </form>

        <div className="tarjeta">
          <h2>Cursos ({cursos.length})</h2>
          {cargando ? (
            <p className="estado">Cargando cursos…</p>
          ) : cursos.length === 0 ? (
            <p className="estado">No hay cursos registrados.</p>
          ) : (
            <div className="tabla-contenedor">
              <table className="tabla">
                <thead>
                  <tr>
                    <th>Curso</th>
                    <th>Docente</th>
                    <th aria-label="Acciones" />
                  </tr>
                </thead>
                <tbody>
                  {cursos.map((c) => (
                    <tr key={c.id}>
                      <td>{c.nombre}</td>
                      <td>{c.docente ?? <em className="estado">Sin asignar</em>}</td>
                      <td className="celda-acciones">
                        <button type="button" className="btn btn-chico" onClick={() => cargarMatriculas(c)}>
                          Matrículas
                        </button>
                        <button type="button" className="btn btn-chico" onClick={() => editar(c)}>
                          Editar
                        </button>
                        <button type="button" className="btn btn-chico btn-peligro" onClick={() => eliminar(c)} disabled={ocupado}>
                          Eliminar
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {seleccionado && (
        <div className="tarjeta" style={{ marginTop: '1.5rem' }}>
          <h2>Matrículas de {seleccionado.nombre} ({matriculas.length})</h2>
          <form className="barra-herramientas" onSubmit={matricular}>
            <select aria-label="Estudiante a matricular" className="buscador" value={estudianteId} onChange={(e) => setEstudianteId(e.target.value)}>
              <option value="">— Seleccione un estudiante —</option>
              {disponibles.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.apellidos}, {e.nombres}
                </option>
              ))}
            </select>
            <button type="submit" className="btn btn-primario" disabled={!estudianteId || ocupado}>
              Matricular
            </button>
          </form>
          {matriculas.length === 0 ? (
            <p className="estado">Aún no hay estudiantes matriculados.</p>
          ) : (
            <table className="tabla">
              <tbody>
                {matriculas.map((m) => (
                  <tr key={m.id}>
                    <td>{m.estudiante}</td>
                    <td>{m.email}</td>
                    <td className="celda-acciones">
                      <button type="button" className="btn btn-chico btn-peligro" onClick={() => retirar(m)} disabled={ocupado}>
                        Retirar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </section>
  )
}
