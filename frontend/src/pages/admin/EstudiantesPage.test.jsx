import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../../services/http'
import EstudiantesPage from './EstudiantesPage'

vi.mock('../../services/estudiantesService', () => ({
  estudiantesService: { listar: vi.fn(), crear: vi.fn(), actualizar: vi.fn(), eliminar: vi.fn() },
}))
const { estudiantesService } = await import('../../services/estudiantesService')

const ana = { id: 1, nombres: 'Ana', apellidos: 'Torres', email: 'ana@x.pe' }
const luis = { id: 2, nombres: 'Luis', apellidos: 'Quispe', email: 'luis@x.pe' }

describe('EstudiantesPage', () => {
  beforeEach(() => {
    estudiantesService.listar.mockResolvedValue([ana, luis])
  })

  it('carga la lista, muestra el contador y filtra con el buscador', async () => {
    render(<EstudiantesPage />)
    expect(screen.getByText('Cargando estudiantes…')).toBeInTheDocument()
    expect(await screen.findByText('Quispe')).toBeInTheDocument()
    expect(screen.getByText('2 estudiantes registrados')).toBeInTheDocument()

    await userEvent.type(screen.getByLabelText('Buscar estudiante por nombre'), 'lu')
    expect(screen.queryByText('Torres')).not.toBeInTheDocument()
    expect(screen.getByText('Mostrando 1 de 2 estudiantes')).toBeInTheDocument()
  })

  it('registra un estudiante, actualiza la lista y muestra mensaje de éxito', async () => {
    estudiantesService.crear.mockResolvedValue({ id: 3, nombres: 'Rosa', apellidos: 'Huamán', email: 'rosa@x.pe' })
    render(<EstudiantesPage />)
    await screen.findByText('Quispe')

    await userEvent.type(screen.getByLabelText('Nombres'), 'Rosa')
    await userEvent.type(screen.getByLabelText('Apellidos'), 'Huamán')
    await userEvent.type(screen.getByLabelText('Email'), 'rosa@x.pe')
    await userEvent.click(screen.getByRole('button', { name: 'Registrar' }))

    expect(await screen.findByText('Estudiante registrado correctamente.')).toBeInTheDocument()
    expect(screen.getByText('Huamán')).toBeInTheDocument()
    expect(screen.getByText('3 estudiantes registrados')).toBeInTheDocument()
  })

  it('elimina tras confirmar y muestra el error del backend si falla', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    estudiantesService.eliminar.mockResolvedValueOnce(null)
    render(<EstudiantesPage />)
    const fila = (await screen.findByText('Torres')).closest('tr')

    await userEvent.click(within(fila).getByRole('button', { name: 'Eliminar' }))
    expect(await screen.findByText('Estudiante eliminado correctamente.')).toBeInTheDocument()
    expect(screen.queryByText('Torres')).not.toBeInTheDocument()

    estudiantesService.eliminar.mockRejectedValueOnce(new ApiError('No existe un estudiante con id 2', 404))
    await userEvent.click(within(screen.getByText('Quispe').closest('tr')).getByRole('button', { name: 'Eliminar' }))
    expect(await screen.findByText('No existe un estudiante con id 2')).toBeInTheDocument()
  })

  it('muestra el error de carga y permite reintentar', async () => {
    estudiantesService.listar.mockRejectedValueOnce(new ApiError('No se pudo conectar con el servidor.', 0))
    render(<EstudiantesPage />)
    expect(await screen.findByText('No se pudo conectar con el servidor.')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByText('Quispe')).toBeInTheDocument()
  })
})
