export default function Mensaje({ tipo, texto, onCerrar }) {
  if (!texto) return null
  return (
    <div className={`mensaje mensaje-${tipo}`} role={tipo === 'error' ? 'alert' : 'status'}>
      <span>{texto}</span>
      {onCerrar && (
        <button type="button" className="btn-cerrar" onClick={onCerrar} aria-label="Cerrar mensaje">
          ×
        </button>
      )}
    </div>
  )
}
