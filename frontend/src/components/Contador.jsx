export default function Contador({ total, mostrados }) {
  const texto =
    mostrados === total
      ? `${total} estudiante${total === 1 ? '' : 's'} registrado${total === 1 ? '' : 's'}`
      : `Mostrando ${mostrados} de ${total} estudiantes`
  return (
    <span className="contador" aria-live="polite">
      {texto}
    </span>
  )
}
