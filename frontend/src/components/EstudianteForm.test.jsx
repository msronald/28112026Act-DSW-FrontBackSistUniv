import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import EstudianteForm from './EstudianteForm'

describe('EstudianteForm', () => {
  it('valida campos obligatorios y email antes de enviar', async () => {
    const onGuardar = vi.fn()
    render(<EstudianteForm onGuardar={onGuardar} />)

    await userEvent.type(screen.getByLabelText('Email'), 'no-es-email')
    await userEvent.click(screen.getByRole('button', { name: 'Registrar' }))

    expect(screen.getByText('Los nombres son obligatorios')).toBeInTheDocument()
    expect(screen.getByText('El email no tiene un formato válido')).toBeInTheDocument()
    expect(onGuardar).not.toHaveBeenCalled()
  })

  it('envía los datos y limpia el formulario si el guardado fue exitoso', async () => {
    const onGuardar = vi.fn().mockResolvedValue({ ok: true })
    render(<EstudianteForm onGuardar={onGuardar} />)

    await userEvent.type(screen.getByLabelText('Nombres'), 'Ana')
    await userEvent.type(screen.getByLabelText('Apellidos'), 'Torres')
    await userEvent.type(screen.getByLabelText('Email'), 'ana@unmsm.edu.pe')
    await userEvent.click(screen.getByRole('button', { name: 'Registrar' }))

    expect(onGuardar).toHaveBeenCalledWith({ nombres: 'Ana', apellidos: 'Torres', email: 'ana@unmsm.edu.pe' })
    expect(screen.getByLabelText('Nombres')).toHaveValue('')
  })

  it('muestra los errores de validación que devuelve el backend', async () => {
    const onGuardar = vi.fn().mockResolvedValue({ ok: false, errores: { email: 'Ya existe ese email' } })
    render(<EstudianteForm onGuardar={onGuardar} />)

    await userEvent.type(screen.getByLabelText('Nombres'), 'Ana')
    await userEvent.type(screen.getByLabelText('Apellidos'), 'Torres')
    await userEvent.type(screen.getByLabelText('Email'), 'ana@unmsm.edu.pe')
    await userEvent.click(screen.getByRole('button', { name: 'Registrar' }))

    expect(await screen.findByText('Ya existe ese email')).toBeInTheDocument()
  })

  it('en modo edición carga los datos del estudiante', () => {
    render(<EstudianteForm estudiante={{ id: 1, nombres: 'Ana', apellidos: 'Torres', email: 'a@b.pe' }} onGuardar={vi.fn()} />)
    expect(screen.getByLabelText('Nombres')).toHaveValue('Ana')
    expect(screen.getByRole('button', { name: 'Guardar cambios' })).toBeInTheDocument()
  })
})
