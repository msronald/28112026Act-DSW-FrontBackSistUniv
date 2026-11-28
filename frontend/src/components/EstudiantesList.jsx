export default function EstudiantesList({ estudiantes, onEditar, onEliminar, eliminandoId, cargando, entidad = 'estudiantes' }) {
  if (cargando) return <p className="estado">Cargando {entidad}…</p>
  if (estudiantes.length === 0) return <p className="estado">No hay {entidad} para mostrar.</p>

  return (
    <div className="tabla-contenedor">
      <table className="tabla">
        <thead>
          <tr>
            <th>Apellidos</th>
            <th>Nombres</th>
            <th>Email</th>
            <th aria-label="Acciones" />
          </tr>
        </thead>
        <tbody>
          {estudiantes.map((e) => (
            <tr key={e.id}>
              <td>{e.apellidos}</td>
              <td>{e.nombres}</td>
              <td>{e.email}</td>
              <td className="celda-acciones">
                <button type="button" className="btn btn-chico" onClick={() => onEditar(e)}>
                  Editar
                </button>
                <button
                  type="button"
                  className="btn btn-chico btn-peligro"
                  onClick={() => onEliminar(e)}
                  disabled={eliminandoId === e.id}
                >
                  {eliminandoId === e.id ? 'Eliminando…' : 'Eliminar'}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
