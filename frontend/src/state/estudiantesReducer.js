// Reducer que administra la lista de estudiantes.
// Es una función pura: recibe el estado y una acción, y devuelve el nuevo estado
// sin modificar el anterior. Así todas las operaciones sobre la lista están en un solo lugar.

export const estadoInicial = { items: [] }

export const ACCIONES = {
  CARGAR: 'CARGAR',
  AGREGAR: 'AGREGAR',
  ACTUALIZAR: 'ACTUALIZAR',
  ELIMINAR: 'ELIMINAR',
}

export function estudiantesReducer(estado, accion) {
  switch (accion.type) {
    case ACCIONES.CARGAR:
      return { ...estado, items: accion.payload }
    case ACCIONES.AGREGAR:
      return { ...estado, items: [...estado.items, accion.payload] }
    case ACCIONES.ACTUALIZAR:
      return {
        ...estado,
        items: estado.items.map((e) => (e.id === accion.payload.id ? accion.payload : e)),
      }
    case ACCIONES.ELIMINAR:
      return { ...estado, items: estado.items.filter((e) => e.id !== accion.payload) }
    default:
      throw new Error(`Acción desconocida: ${accion.type}`)
  }
}

/** Compara sin distinguir mayúsculas ni tildes ("josé" encuentra a "Jose"). */
export function normalizar(texto) {
  return texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim()
}

export function filtrarPorNombre(estudiantes, busqueda) {
  const termino = normalizar(busqueda)
  if (!termino) return estudiantes
  return estudiantes.filter((e) => normalizar(`${e.nombres} ${e.apellidos}`).includes(termino))
}
