import { useEffect, useState } from 'react'
import Mensaje from '../../components/Mensaje'
import { academicoService } from '../../services/academicoService'

/** Vista del estudiante: sus cursos y sus calificaciones (solo lectura). */
export default function EstudiantePage() {
  const [cursos, setCursos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    academicoService
      .cursosDelEstudiante()
      .then(setCursos)
      .catch((err) => setError(err.message))
      .finally(() => setCargando(false))
  }, [])

  return (
    <section className="pagina">
      <h1>Mis cursos y calificaciones</h1>
      <Mensaje tipo="error" texto={error} />
      {cargando ? (
        <p className="estado">Cargando…</p>
      ) : cursos.length === 0 ? (
        <p className="estado">No está matriculado en ningún curso.</p>
      ) : (
        <div className="tarjeta tabla-contenedor">
          <table className="tabla">
            <thead>
              <tr>
                <th>Curso</th>
                <th>Docente</th>
                <th>Calificaciones</th>
              </tr>
            </thead>
            <tbody>
              {cursos.map((c) => (
                <tr key={c.cursoId}>
                  <td>{c.curso}</td>
                  <td>{c.docente ?? 'Sin asignar'}</td>
                  <td>
                    {c.calificaciones.length === 0
                      ? 'Sin notas registradas'
                      : c.calificaciones.map((n) => `${n.evaluacion}: ${n.nota}`).join(' · ')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
