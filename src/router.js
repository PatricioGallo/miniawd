// Rutas con hash (#/estadisticas): funcionan en GitHub Pages sin configurar nada.
const path = () => window.location.hash.replace(/^#\/?/, '').split('?')[0].split('/')
export const readRoute = () => path()[0] || ''
export const readSub = () => path()[1] || ''

export function go(route) {
  window.location.hash = route ? `/${route}` : '/'
}
