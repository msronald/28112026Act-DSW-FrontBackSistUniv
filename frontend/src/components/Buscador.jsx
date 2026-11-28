export default function Buscador({ valor, onChange }) {
  return (
    <input
      type="search"
      className="buscador"
      placeholder="Buscar por nombre o apellido…"
      aria-label="Buscar estudiante por nombre"
      value={valor}
      onChange={(e) => onChange(e.target.value)}
    />
  )
}
