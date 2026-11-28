import { request } from './http'

const BASE = '/api/estudiantes'

export const estudiantesService = {
  listar: () => request(BASE),
  crear: (estudiante) => request(BASE, { method: 'POST', body: estudiante }),
  actualizar: (id, estudiante) => request(`${BASE}/${id}`, { method: 'PUT', body: estudiante }),
  eliminar: (id) => request(`${BASE}/${id}`, { method: 'DELETE' }),
}
