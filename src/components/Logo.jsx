/** Silueta de gato sentado (logo de Minia Web Designs). Toma el color del texto. */
export function CatMark({ size = 28, title = 'Minia Web Designs' }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} role="img" aria-label={title} fill="currentColor">
      {/* cabeza con orejas */}
      <path d="M20.5 9.5 L22 2.5 L28.2 8.4 C30.7 7.9 33.3 7.9 35.8 8.4 L42 2.5 L43.5 9.5 C46.3 12.2 47.6 15.6 47.2 19.3 C46.5 25.6 40 29.8 32 29.8 C24 29.8 17.5 25.6 16.8 19.3 C16.4 15.6 17.7 12.2 20.5 9.5 Z" />
      {/* cuerpo */}
      <path d="M23.5 27 C17.5 33.5 14.5 42.5 15.6 50.5 C16.2 55 18.6 58.6 22.5 60.2 L41.5 60.2 C45.4 58.6 47.8 55 48.4 50.5 C49.5 42.5 46.5 33.5 40.5 27 C37.8 28.6 34.9 29.4 32 29.4 C29.1 29.4 26.2 28.6 23.5 27 Z" />
      {/* cola */}
      <path
        d="M44 58.5 C52 60 58.5 55.5 58.5 48.5 C58.5 43 54.5 40.5 51.5 42.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="4.2"
        strokeLinecap="round"
      />
    </svg>
  )
}

export default function Logo({ compact = false }) {
  return (
    <span className="logo">
      <CatMark />
      {!compact && (
        <span className="logo-text">
          Minia <span className="logo-sub">Web Designs</span>
        </span>
      )}
    </span>
  )
}
