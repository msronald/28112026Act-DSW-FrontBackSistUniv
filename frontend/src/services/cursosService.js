import { request } from './http'

const BASE = '/api/cursos'

export const cursosService = {
  listar: () => request(BASE),
  crear: (curso) => request(BASE, { method: 'POST', body: curso }),
  actualizar: (id, curso) => request(`${BASE}/${id}`, { method: 'PUT', body: curso }),
  eliminar: (id) => request(`${BASE}/${id}`, { method: 'DELETE' }),
  matriculas: (id) => request(`${BASE}/${id}/matriculas`),
  matricular: (id, estudianteId) => request(`${BASE}/${id}/matriculas`, { method: 'POST', body: { estudianteId } }),
  retirar: (id, matriculaId) => request(`${BASE}/${id}/matriculas/${matriculaId}`, { method: 'DELETE' }),
}
