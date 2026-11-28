import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Rutas } from '../App'
import { AuthProvider } from '../context/AuthContext'
import { ApiError } from '../services/http'

vi.mock('../services/authService', () => ({
  authService: { usuarioActual: vi.fn(), login: vi.fn(), logout: vi.fn() },
}))
vi.mock('../services/academicoService', () => ({
  academicoService: { cursosDelEstudiante: vi.fn().mockResolvedValue([]), cursosDelDocente: vi.fn().mockResolvedValue([]) },
}))
vi.mock('../services/estudiantesService', () => ({
  estudiantesService: { listar: vi.fn().mockResolvedValue([]) },
}))
const { authService } = await import('../services/authService')

const estudiante = { id: 5, username: 'estudiante1', rol: 'ESTUDIANTE', nombre: 'Ana Torres' }
const admin = { id: 1, username: 'admin', rol: 'ADMIN', nombre: 'Administrador' }

function app(ruta) {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <AuthProvider>
        <Rutas />
      </AuthProvider>
    </MemoryRouter>,
  )
}

describe('rutas protegidas por rol', () => {
  beforeEach(() => vi.clearAllMocks())

  it('sin sesión redirige al login', async () => {
    authService.usuarioActual.mockResolvedValue(null)
    app('/admin/estudiantes')
    expect(await screen.findByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument()
  })

  it('un estudiante que entra a una ruta de administrador ve "Acceso no autorizado"', async () => {
    authService.usuarioActual.mockResolvedValue(estudiante)
    app('/admin/estudiantes')
    expect(await screen.findByRole('heading', { name: 'Acceso no autorizado' })).toBeInTheDocument()
    expect(screen.queryByText('Gestión de estudiantes')).not.toBeInTheDocument()
  })

  it('el administrador accede a la gestión de estudiantes y ve su menú', async () => {
    authService.usuarioActual.mockResolvedValue(admin)
    app('/admin/estudiantes')
    expect(await screen.findByRole('heading', { name: 'Gestión de estudiantes' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Cursos' })).toBeInTheDocument()
  })

  it('al iniciar sesión lleva al inicio de su rol; con error muestra el mensaje', async () => {
    authService.usuarioActual.mockResolvedValue(null)
    authService.login
      .mockRejectedValueOnce(new ApiError('Usuario o contraseña incorrectos.', 401))
      .mockResolvedValueOnce(estudiante)
    app('/login')

    await userEvent.type(await screen.findByLabelText('Usuario'), 'estudiante1')
    await userEvent.type(screen.getByLabelText('Contraseña'), 'mala')
    await userEvent.click(screen.getByRole('button', { name: 'Ingresar' }))
    expect(await screen.findByText('Usuario o contraseña incorrectos.')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Ingresar' }))
    expect(await screen.findByRole('heading', { name: 'Mis cursos y calificaciones' })).toBeInTheDocument()
  })

  it('cerrar sesión vuelve al login', async () => {
    authService.usuarioActual.mockResolvedValue(estudiante)
    authService.logout.mockResolvedValue()
    app('/estudiante')
    await userEvent.click(await screen.findByRole('button', { name: 'Cerrar sesión' }))
    expect(await screen.findByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument()
    expect(authService.logout).toHaveBeenCalled()
  })
})
