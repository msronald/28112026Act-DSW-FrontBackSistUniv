import { request } from './http'

const BASE = '/api/docentes'

export const docentesService = {
  listar: () => request(BASE),
  crear: (docente) => request(BASE, { method: 'POST', body: docente }),
  actualizar: (id, docente) => request(`${BASE}/${id}`, { method: 'PUT', body: docente }),
  eliminar: (id) => request(`${BASE}/${id}`, { method: 'DELETE' }),
}
