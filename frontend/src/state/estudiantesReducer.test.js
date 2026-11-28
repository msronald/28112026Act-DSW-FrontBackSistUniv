import { describe, expect, it } from 'vitest'
import { ACCIONES, estudiantesReducer, filtrarPorNombre } from './estudiantesReducer'

const ana = { id: 1, nombres: 'Ana', apellidos: 'Torres', email: 'ana@x.pe' }
const jose = { id: 2, nombres: 'José', apellidos: 'Pérez', email: 'jose@x.pe' }

describe('estudiantesReducer', () => {
  it('CARGAR reemplaza la lista', () => {
    expect(estudiantesReducer({ items: [] }, { type: ACCIONES.CARGAR, payload: [ana] }).items).toEqual([ana])
  })

  it('AGREGAR añade sin mutar el estado anterior', () => {
    const anterior = { items: [ana] }
    const nuevo = estudiantesReducer(anterior, { type: ACCIONES.AGREGAR, payload: jose })
    expect(nuevo.items).toEqual([ana, jose])
    expect(anterior.items).toEqual([ana])
  })

  it('ACTUALIZAR reemplaza solo el estudiante con el mismo id', () => {
    const editado = { ...ana, nombres: 'Ana María' }
    const nuevo = estudiantesReducer({ items: [ana, jose] }, { type: ACCIONES.ACTUALIZAR, payload: editado })
    expect(nuevo.items).toEqual([editado, jose])
  })

  it('ELIMINAR quita por id', () => {
    expect(estudiantesReducer({ items: [ana, jose] }, { type: ACCIONES.ELIMINAR, payload: 1 }).items).toEqual([jose])
  })

  it('rechaza acciones desconocidas', () => {
    expect(() => estudiantesReducer({ items: [] }, { type: 'OTRA' })).toThrow()
  })
})

describe('filtrarPorNombre', () => {
  it('filtra por nombre o apellido sin distinguir mayúsculas ni tildes', () => {
    expect(filtrarPorNombre([ana, jose], 'jose')).toEqual([jose])
    expect(filtrarPorNombre([ana, jose], 'PEREZ')).toEqual([jose])
    expect(filtrarPorNombre([ana, jose], '  ')).toEqual([ana, jose])
  })
})
