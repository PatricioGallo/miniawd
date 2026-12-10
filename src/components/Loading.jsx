export default function Loading({ label = 'Cargando…' }) {
  return (
    <div className="page loading" role="status">
      <span className="spinner" aria-hidden="true" />
      {label}
    </div>
  )
}
