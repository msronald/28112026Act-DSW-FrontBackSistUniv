import { request } from './http'

export const academicoService = {
  // Docente
  cursosDelDocente: () => request('/api/docente/cursos'),
  alumnos: (cursoId) => request(`/api/docente/cursos/${cursoId}/alumnos`),
  registrarCalificacion: (matriculaId, calificacion) =>
    request(`/api/docente/matriculas/${matriculaId}/calificaciones`, { method: 'POST', body: calificacion }),
  // Estudiante
  cursosDelEstudiante: () => request('/api/estudiante/cursos'),
}
