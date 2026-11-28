import { useEffect, useState } from 'react'
import Mensaje from '../../components/Mensaje'
import { academicoService } from '../../services/academicoService'

const VACIO = { matriculaId: '', evaluacion: '', nota: '' }

/** Vista del docente: sus cursos, sus alumnos y el registro de calificaciones. */
export default function DocentePage() {
  const [cursos, setCursos] = useState([])
  const [curso, setCurso] = useState(null)
  const [alumnos, setAlumnos] = useState([])
  const [form, setForm] = useState(VACIO)
  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [mensaje, setMensaje] = useState(null)

  useEffect(() => {
    academicoService
      .cursosDelDocente()
      .then(setCursos)
      .catch((err) => setMensaje({ tipo: 'error', texto: err.message }))
      .finally(() => setCargando(false))
  }, [])

  async function abrir(c) {
    setCurso(c)
    setForm(VACIO)
    setMensaje(null)
    try {
      setAlumnos(await academicoService.alumnos(c.id))
    } catch (err) {
      setMensaje({ tipo: 'error', texto: err.message })
    }
  }

  async function registrar(e) {
    e.preventDefault()
    const nota = Number(form.nota)
    if (!form.matriculaId || !form.evaluacion.trim() || form.nota === '' || Number.isNaN(nota) || nota < 0 || nota > 20) {
      setMensaje({ tipo: 'error', texto: 'Seleccione un alumno, indique la evaluación y una nota entre 0 y 20.' })
      return
    }
    setGuardando(true)
    setMensaje(null)
    try {
      await academicoService.registrarCalificacion(form.matriculaId, { evaluacion: form.evaluacion.trim(), nota })
      setAlumnos(await academicoService.alumnos(curso.id))
      setForm(VACIO)
      setMensaje({ tipo: 'exito', texto: 'Calificación registrada correctamente.' })
    } catch (err) {
      setMensaje({ tipo: 'error', texto: err.message })
    } finally {
      setGuardando(false)
    }
  }

  return (
    <section className="pagina">
      <h1>Mis cursos</h1>
      <Mensaje {...mensaje} onCerrar={() => setMensaje(null)} />
      {cargando ? (
        <p className="estado">Cargando cursos…</p>
      ) : cursos.length === 0 ? (
        <p className="estado">No tiene cursos asignados.</p>
      ) : (
        <div className="barra-herramientas">
          {cursos.map((c) => (
            <button
              type="button"
              key={c.id}
              className={`btn ${curso?.id === c.id ? 'btn-primario' : ''}`}
              onClick={() => abrir(c)}
            >
              {c.nombre}
            </button>
          ))}
        </div>
      )}

      {curso && (
        <div className="tarjeta">
          <h2>{curso.nombre}: alumnos y calificaciones</h2>
          <form className="barra-herramientas" onSubmit={registrar} noValidate>
            <select
              aria-label="Alumno"
              className="buscador"
              value={form.matriculaId}
              onChange={(e) => setForm({ ...form, matriculaId: e.target.value })}
            >
              <option value="">— Alumno —</option>
              {alumnos.map((a) => (
                <option key={a.matriculaId} value={a.matriculaId}>
                  {a.estudiante}
                </option>
              ))}
            </select>
            <input
              aria-label="Evaluación"
              className="buscador"
              placeholder="Evaluación (ej. Examen final)"
              value={form.evaluacion}
              onChange={(e) => setForm({ ...form, evaluacion: e.target.value })}
            />
            <input
              aria-label="Nota"
              className="buscador"
              type="number"
              min="0"
              max="20"
              step="0.5"
              placeholder="Nota (0-20)"
              value={form.nota}
              onChange={(e) => setForm({ ...form, nota: e.target.value })}
            />
            <button type="submit" className="btn btn-primario" disabled={guardando}>
              {guardando ? 'Registrando…' : 'Registrar nota'}
            </button>
          </form>
          {alumnos.length === 0 ? (
            <p className="estado">No hay alumnos matriculados.</p>
          ) : (
            <table className="tabla">
              <thead>
                <tr>
                  <th>Alumno</th>
                  <th>Email</th>
                  <th>Calificaciones</th>
                </tr>
              </thead>
              <tbody>
                {alumnos.map((a) => (
                  <tr key={a.matriculaId}>
                    <td>{a.estudiante}</td>
                    <td>{a.email}</td>
                    <td>
                      {a.calificaciones.length === 0
                        ? '—'
                        : a.calificaciones.map((c) => `${c.evaluacion}: ${c.nota}`).join(' · ')}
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
