const nf = new Intl.NumberFormat('es-AR')
const nf1 = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 1 })

export const num = (n) => nf.format(Math.round(Number(n) || 0))

/** 1.284 / 12,9 mil / 4,2 M */
export function compact(n) {
  n = Number(n) || 0
  if (Math.abs(n) >= 1e6) return `${nf1.format(n / 1e6)} M`
  if (Math.abs(n) >= 1e4) return `${nf1.format(n / 1e3)} mil`
  return nf.format(Math.round(n))
}

export const pct = (part, total) => (total ? Math.round((100 * part) / total) : 0)

/** Horas con un decimal: "12,5 h" (o minutos si es menos de una hora). */
export function hours(seconds) {
  const s = Number(seconds) || 0
  if (s < 3600) return `${Math.round(s / 60)} min`
  return `${nf1.format(s / 3600)} h`
}

/** "5:07" o "1:02:33" */
export function clock(seconds) {
  const s = Math.round(Number(seconds) || 0)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const ss = String(s % 60).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`
}

const dShort = new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'short', timeZone: 'UTC' })
const dLong = new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'long', year: 'numeric' })

/** Fecha "YYYY-MM-DD" → "9 dic" */
export const dayShort = (iso) => dShort.format(new Date(`${iso}T00:00:00Z`)).replace('.', '')
export const dateLong = (ts) => (ts ? dLong.format(new Date(ts)) : '—')

export function ago(ts) {
  if (!ts) return 'nunca'
  const d = (Date.now() - new Date(ts).getTime()) / 1000
  if (d < 90) return 'recién'
  if (d < 3600) return `hace ${Math.round(d / 60)} min`
  if (d < 86400) return `hace ${Math.round(d / 3600)} h`
  const days = Math.round(d / 86400)
  return days === 1 ? 'ayer' : `hace ${days} días`
}

export const WEEKDAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']

/** Fecha local de hoy en Buenos Aires como "YYYY-MM-DD" */
export const todayAR = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Argentina/Buenos_Aires' })

export function addDays(iso, n) {
  const d = new Date(`${iso}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}
