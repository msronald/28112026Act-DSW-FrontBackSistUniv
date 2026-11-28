import { useCallback, useEffect, useMemo, useReducer, useState } from 'react'
import Buscador from '../../components/Buscador'
import Contador from '../../components/Contador'
import EstudianteForm from '../../components/EstudianteForm'
import EstudiantesList from '../../components/EstudiantesList'
import Mensaje from '../../components/Mensaje'
import { estudiantesService } from '../../services/estudiantesService'
import { ACCIONES, estadoInicial, estudiantesReducer, filtrarPorNombre } from '../../state/estudiantesReducer'

/**
 * Componente contenedor: es el único dueño del estado de estudiantes y lo comparte
 * con los componentes hijos mediante props (estado elevado / lifting state up).
 */
export default function EstudiantesPage() {
  // Lista de estudiantes: useReducer centraliza agregar, actualizar y eliminar.
  const [{ items: estudiantes }, dispatch] = useReducer(estudiantesReducer, estadoInicial)

  // Estado de la interfaz: useState para valores independientes.
  const [busqueda, setBusqueda] = useState('')
  const [editando, setEditando] = useState(null)

  // Estados de las solicitudes HTTP: carga, error y respuesta exitosa.
  const [cargando, setCargando] = useState(true)
  const [errorCarga, setErrorCarga] = useState(null)
  const [guardando, setGuardando] = useState(false)
  const [eliminandoId, setEliminandoId] = useState(null)
  const [mensaje, setMensaje] = useState(null) // { tipo: 'exito' | 'error', texto }

  const cargar = useCallback(async () => {
    setCargando(true)
    setErrorCarga(null)
    try {
      dispatch({ type: ACCIONES.CARGAR, payload: await estudiantesService.listar() })
    } catch (err) {
      setErrorCarga(err.message)
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => {
    cargar()
  }, [cargar])

  // Valor derivado: no se guarda otra copia de la lista, se calcula a partir del estado.
  const filtrados = useMemo(() => filtrarPorNombre(estudiantes, busqueda), [estudiantes, busqueda])

  async function guardar(datos) {
    setGuardando(true)
    setMensaje(null)
    try {
      if (editando) {
        const actualizado = await estudiantesService.actualizar(editando.id, datos)
        dispatch({ type: ACCIONES.ACTUALIZAR, payload: actualizado })
        setEditando(null)
        setMensaje({ tipo: 'exito', texto: 'Estudiante actualizado correctamente.' })
      } else {
        const creado = await estudiantesService.crear(datos)
        dispatch({ type: ACCIONES.AGREGAR, payload: creado })
        setMensaje({ tipo: 'exito', texto: 'Estudiante registrado correctamente.' })
      }
      return { ok: true }
    } catch (err) {
      setMensaje({ tipo: 'error', texto: err.message })
      return { ok: false, errores: err.errors }
    } finally {
      setGuardando(false)
    }
  }

  async function eliminar(estudiante) {
    if (!window.confirm(`¿Eliminar a ${estudiante.nombres} ${estudiante.apellidos}?`)) return
    setEliminandoId(estudiante.id)
    setMensaje(null)
    try {
      await estudiantesService.eliminar(estudiante.id)
      dispatch({ type: ACCIONES.ELIMINAR, payload: estudiante.id })
      if (editando?.id === estudiante.id) setEditando(null)
      setMensaje({ tipo: 'exito', texto: 'Estudiante eliminado correctamente.' })
    } catch (err) {
      setMensaje({ tipo: 'error', texto: err.message })
    } finally {
      setEliminandoId(null)
    }
  }

  return (
    <section className="pagina">
      <h1>Gestión de estudiantes</h1>
      <Mensaje {...mensaje} onCerrar={() => setMensaje(null)} />
      <div className="columnas">
        <EstudianteForm
          key={editando?.id ?? 'nuevo'}
          estudiante={editando}
          onGuardar={guardar}
          onCancelar={() => setEditando(null)}
          guardando={guardando}
        />
        <div className="tarjeta">
          <h2>Estudiantes registrados</h2>
          <div className="barra-herramientas">
            <Buscador valor={busqueda} onChange={setBusqueda} />
            <Contador total={estudiantes.length} mostrados={filtrados.length} />
          </div>
          {errorCarga ? (
            <div>
              <Mensaje tipo="error" texto={errorCarga} />
              <button type="button" className="btn" onClick={cargar}>
                Reintentar
              </button>
            </div>
          ) : (
            <EstudiantesList
              estudiantes={filtrados}
              cargando={cargando}
              onEditar={setEditando}
              onEliminar={eliminar}
              eliminandoId={eliminandoId}
            />
          )}
        </div>
      </div>
    </section>
  )
}
