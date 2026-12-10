// Backend simulado (npm run dev:mock): datos de ejemplo para ver la página sin Supabase.
// Todo lo que muestra en este modo es inventado.
import { addDays, todayAR } from '../format.js'

export const MOCK = true
let user = { id: 'demo', user_metadata: { username: 'demo' } } // arranca logueado para ver todo
const listeners = new Set()
const emit = () => listeners.forEach((cb) => cb(user))

// Generador con semilla, para que los datos de ejemplo no cambien al recargar
let seed = 7
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1))

export async function getSessionUser() {
  return user
}
export function onAuthChange(cb) {
  listeners.add(cb)
  return () => listeners.delete(cb)
}
export async function signIn(username) {
  user = { id: 'demo', user_metadata: { username: username || 'demo' } }
  emit()
  return user
}
export const signUp = ({ username }) => signIn(username)
export const signInWithGoogle = () => signIn('demo.google')
export async function signOut() {
  user = null
  emit()
}

// Perfil de ejemplo (la configuración lo cambia en memoria)
let mockProfile = { first_name: 'Demo', last_name: 'Gato', avatar_url: null, truco_bio: 'Siempre con flor.', truco_links: { instagram: 'demo.gato' }, sudoku_bio: null, sudoku_links: {}, sudoku_private: false }

const LEVELS = ['principiante', 'facil', 'medio', 'dificil']
const GAMES = ['sudoku', 'truco', 'chinchon']

export async function myStats() {
  seed = 11
  const today = todayAR()
  const by_day = []
  const sudoku = []
  const log = []
  let pts = 0
  for (let i = 180; i >= 0; i--) {
    const day = addDays(today, -i)
    if (rnd() < 0.45) continue
    for (const game of GAMES) {
      if (rnd() < (game === 'truco' ? 0.35 : 0.6)) continue
      const games = ri(1, 4)
      by_day.push({ day, game, games, seconds: games * ri(300, 900) })
      if (game === 'sudoku')
        for (let k = 0; k < games; k++)
          sudoku.push({
            level: LEVELS[Math.min(3, Math.floor((180 - i) / 50 + rnd()))],
            seconds: ri(200, 1100),
            errors: ri(0, 4),
            hints_used: ri(0, 1),
            created_at: `${day}T2${ri(0, 3)}:00:00Z`,
          })
      if (game === 'truco')
        for (let k = 0; k < games; k++) {
          const delta = rnd() < 0.56 ? ri(10, 30) : -ri(1, 8)
          pts = Math.max(0, pts + delta)
          log.push({ at: `${day}T22:00:00Z`, delta, points: pts })
        }
    }
  }
  const per = (g) => by_day.filter((d) => d.game === g)
  const sum = (a, k) => a.reduce((s, x) => s + x[k], 0)
  const by_hour = []
  for (let dow = 1; dow <= 7; dow++)
    for (let hour = 0; hour < 24; hour++) {
      const evening = hour >= 19 || hour <= 1 ? 3 : hour >= 12 && hour <= 14 ? 1.5 : 0.3
      const n = Math.round(rnd() * evening * (dow >= 5 ? 1.6 : 1))
      if (n) by_hour.push({ dow, hour, n })
    }
  const tLog = log.slice(-300)
  return {
    profile: { ...mockProfile, username: user?.user_metadata?.username ?? 'demo', created_at: `${addDays(today, -200)}T12:00:00Z` },
    is_admin: true,
    totals: {
      games: sum(by_day, 'games'),
      wins: Math.round(sum(by_day, 'games') * 0.6),
      seconds: sum(by_day, 'seconds'),
      active_days: new Set(by_day.map((d) => d.day)).size,
      streak_days: 4,
      first_at: `${addDays(today, -180)}T20:00:00Z`,
      last_at: `${today}T20:00:00Z`,
    },
    per_game: Object.fromEntries(
      GAMES.map((g) => [g, { games: sum(per(g), 'games'), wins: Math.round(sum(per(g), 'games') * 0.55), seconds: sum(per(g), 'seconds'), last_at: `${today}T20:00:00Z` }])
    ),
    sudoku,
    truco: { rating: { points: pts, games: log.length, wins: log.filter((l) => l.delta > 0).length, streak: 3 }, position: 4, players: 57, log: tLog },
    chinchon: { played: sum(per('chinchon'), 'games'), wins: Math.round(sum(per('chinchon'), 'games') * 0.4), chinchones: 3, abandoned: 2, points: 812, by_players: { 2: 30, 3: 12, 4: 9 }, position: 6 },
    by_day,
    by_hour,
  }
}

export async function adminStats(days = 30) {
  seed = 23 + days
  const today = todayAR()
  const daily = []
  for (let i = days - 1; i >= 0; i--) {
    const day = addDays(today, -i)
    const growth = 1 + (days - i) / days
    const weekend = [0, 6].includes(new Date(`${day}T12:00:00Z`).getUTCDay()) ? 1.4 : 1
    const games = { sudoku: Math.round(ri(4, 12) * growth * weekend), truco: Math.round(ri(10, 30) * growth * weekend), chinchon: Math.round(ri(1, 8) * growth * weekend) }
    const players = { sudoku: Math.ceil(games.sudoku / 3), truco: Math.ceil(games.truco / 4), chinchon: Math.ceil(games.chinchon / 2) }
    daily.push({
      day,
      signups: ri(0, 5),
      active: players.sudoku + players.truco + players.chinchon - ri(0, 3),
      games,
      players,
      seconds: { sudoku: games.sudoku * ri(300, 500), truco: games.truco * ri(500, 800), chinchon: games.chinchon * ri(500, 900) },
    })
  }
  const sum = (f) => daily.reduce((s, d) => s + f(d), 0)
  const growth = []
  let total = 40
  for (let i = 120; i >= 0; i -= 1) {
    total += ri(0, 3)
    growth.push({ day: addDays(today, -i), total })
  }
  const heatmap = []
  for (let dow = 1; dow <= 7; dow++)
    for (let hour = 0; hour < 24; hour++) {
      const w = hour >= 19 || hour <= 1 ? 8 : hour >= 12 && hour <= 15 ? 4 : hour < 7 ? 0.3 : 1.5
      heatmap.push({ dow, hour, n: Math.round(rnd() * w * (dow >= 5 ? 1.5 : 1) * 4) })
    }
  const names = ['gatito', 'ana.p', 'mate_amargo', 'lucho', 'sofi', 'el_ancho', 'pepa', 'tincho', 'caro', 'nico99', 'juli', 'fede']
  const top = Object.fromEntries(
    GAMES.map((g) => [g, names.map((n) => ({ username: n, avatar_url: null, games: ri(3, 80), wins: ri(1, 40), seconds: ri(1800, 90000) })).sort((a, b) => b.seconds - a.seconds).slice(0, 10)])
  )
  const pg = (g) => ({
    players: ri(40, 200),
    players_period: ri(20, 90),
    games: ri(500, 4000),
    games_period: sum((d) => d.games[g]),
    wins_period: Math.round(sum((d) => d.games[g]) * (g === 'sudoku' ? 1 : 0.5)),
    seconds: ri(4e5, 2e6),
    seconds_period: sum((d) => d.seconds[g]),
    avg_game_seconds: ri(300, 900),
    active_7: ri(10, 60),
  })
  return {
    days,
    generated_at: new Date().toISOString(),
    users: { total: total, google: Math.round(total * 0.6), password: Math.round(total * 0.35), both: Math.round(total * 0.05), new_period: sum((d) => d.signups), new_prev: Math.round(sum((d) => d.signups) * 0.8), never_played: 14, active_today: daily.at(-1).active, active_7: 64, active_30: 120, active_period: 120, active_prev: 96, signed_in_7: 70 },
    totals: { games: 15000, games_period: sum((d) => d.games.sudoku + d.games.truco + d.games.chinchon), games_prev: 2100, seconds: 9e6, seconds_period: sum((d) => d.seconds.sudoku + d.seconds.truco + d.seconds.chinchon), seconds_prev: 1.2e6 },
    per_game: { sudoku: pg('sudoku'), truco: pg('truco'), chinchon: pg('chinchon') },
    daily,
    growth,
    overlap: { truco: 60, sudoku: 35, chinchon: 18, 'sudoku+truco': 22, 'chinchon+truco': 14, 'chinchon+sudoku': 6, 'chinchon+sudoku+truco': 9 },
    heatmap,
    cohorts: [0, 1, 2, 3, 4, 5, 6, 7].map((w) => {
      const size = ri(8, 30)
      const weeks = 8 - w > 6 ? 6 : 8 - w
      return { week: addDays(today, -7 * (8 - w)), size, retained: Array.from({ length: weeks }, (_, k) => Math.round(size * (k === 0 ? 0.8 : 0.55 / (1 + k * 0.35)) * (0.8 + rnd() * 0.3))) }
    }),
    sudoku: {
      levels: [
        { level: 'principiante', games: 220, players: 60, avg_seconds: 260, best_seconds: 95, avg_errors: 1.8, hints: 0.4 },
        { level: 'facil', games: 160, players: 41, avg_seconds: 390, best_seconds: 160, avg_errors: 1.4, hints: 0.3 },
        { level: 'medio', games: 90, players: 22, avg_seconds: 720, best_seconds: 330, avg_errors: 1.1, hints: 0.3 },
        { level: 'dificil', games: 35, players: 9, avg_seconds: 1200, best_seconds: 610, avg_errors: 0.9, hints: 0.2 },
        { level: 'experto', games: 8, players: 3, avg_seconds: 1650, best_seconds: 1100, avg_errors: 0.6, hints: 0.1 },
      ],
      clean_share: 34,
    },
    truco: {
      points: Array.from({ length: 140 }, () => Math.round(Math.exp(rnd() * 8))),
      rooms: { finished: 640, cancelled: 210, playing: 4, waiting: 3 },
      visits_period: 5400,
      visitors_period: 1900,
      devices: { android: 2600, ios: 1800, desktop: 900, otro: 100 },
      installed_share: 23,
      online_now: 17,
      playing_now: 9,
    },
    chinchon: { games: 300, wins: 110, chinchones: 21, abandoned: 14, by_players: { 2: 180, 3: 80, 4: 40 } },
    top,
    recent_users: names.map((n, i) => ({ username: n, first_name: n, avatar_url: null, created_at: `${addDays(today, -i)}T15:00:00Z`, google: i % 2 === 0, games: GAMES.filter(() => rnd() < 0.5), last_active: rnd() < 0.7 ? addDays(today, -ri(0, i)) : null })),
  }
}

// ---------- Contacto y avisos (en memoria) ----------
const now = Date.now()
let contacts = [
  { source: 'minia', id: 3, first_name: 'Lucía', last_name: 'Pérez', email: 'lucia@example.com', message: 'Hola! Tengo un club de truco y me gustaría una página con torneos y ranking propio. ¿Hacen algo así?', status: 'nuevo', created_at: new Date(now - 36e5).toISOString(), username: null },
  { source: 'truco', id: 7, first_name: 'Martín', last_name: 'Gómez', email: 'martin@example.com', message: 'No me deja entrar a una mesa de 4, se queda cargando.', status: 'nuevo', created_at: new Date(now - 5 * 36e5).toISOString(), username: 'martin.g' },
  { source: 'minia', id: 2, first_name: 'Sofía', last_name: 'López', email: 'sofi@example.com', message: 'Me encantó el Sudokazo, ¿van a sacar modo de a dos?', status: 'resuelto', created_at: new Date(now - 50 * 36e5).toISOString(), username: 'sofi' },
]
const contactListeners = new Set()
const contactsChanged = () => contactListeners.forEach((cb) => cb())
export async function sendContact({ firstName, lastName, email, message }) {
  if (!firstName?.trim() || !lastName?.trim()) throw new Error('Escribí tu nombre y tu apellido.')
  if (!/\S+@\S+\.\S+/.test(email ?? '')) throw new Error('Ese mail no parece válido.')
  if ((message ?? '').trim().length < 5) throw new Error('Escribí tu mensaje.')
  contacts = [{ source: 'minia', id: Date.now(), first_name: firstName.trim(), last_name: lastName.trim(), email: email.trim(), message: message.trim(), status: 'nuevo', created_at: new Date().toISOString(), username: user?.user_metadata?.username ?? null }, ...contacts]
  contactsChanged()
}
export const listContacts = async () => contacts.map((c) => ({ ...c }))
export async function setContactStatus(source, id, status) {
  contacts = contacts.map((c) => (c.source === source && c.id === id ? { ...c, status } : c))
  contactsChanged()
}
export async function deleteContact(source, id) {
  contacts = contacts.filter((c) => !(c.source === source && c.id === id))
  contactsChanged()
}
export function subscribeContacts(cb) {
  contactListeners.add(cb)
  return () => contactListeners.delete(cb)
}
export const pushSubscribe = async () => ({ ok: true })
export const pushUnsubscribe = async () => ({ ok: true })
export const pushTest = async () => ({ ok: true, configured: true, sent: 1 })
export const pushBroadcast = async () => ({ ok: true, configured: true, sent: 3, total: 3 })
export const pushCount = async () => ({ ok: true, count: 3 })

// ---------- Configuración de la cuenta ----------
export const TRUCO_DEFAULTS = { country: null, private_profile: false, notify_invites: true, notify_friends: true, notify_turn: true, notify_news: true, notify_signups: true }
let mockEmail = { email: 'demo@mail.com', verified: true }
let mockTruco = { ...TRUCO_DEFAULTS, country: 'AR' }
const wait = (ms = 250) => new Promise((r) => setTimeout(r, ms))
export async function getAccount() {
  await wait()
  return {
    profile: { id: 'demo', username: user?.user_metadata?.username ?? 'demo', ...mockProfile },
    email: { ...mockEmail },
    truco: { ...mockTruco },
    auth: { password: true, google: false, googleEmail: null },
  }
}
export async function updateProfile(patch) {
  await wait()
  mockProfile = { ...mockProfile, ...patch }
  emit()
  return { id: 'demo', ...mockProfile }
}
export async function saveTrucoSettings(patch) {
  await wait()
  mockTruco = { ...mockTruco, ...patch }
  return { ...mockTruco }
}
export async function uploadAvatar(file) {
  mockProfile = { ...mockProfile, avatar_url: URL.createObjectURL(file) }
  emit()
  return { id: 'demo', ...mockProfile }
}
export async function removeAvatar() {
  mockProfile = { ...mockProfile, avatar_url: null }
  emit()
  return { id: 'demo', ...mockProfile }
}
export async function linkGoogle() {
  throw new Error('En el modo de prueba no se puede vincular Google.')
}
export async function sendEmailCode(raw) {
  await wait()
  return String(raw).trim().toLowerCase()
}
export async function confirmEmail(email, code) {
  await wait()
  if (code !== '123456') throw new Error('El código no es correcto (en el modo de prueba es 123456).')
  mockEmail = { email, verified: true }
  return { ...mockEmail }
}
export async function changePassword(current, next) {
  await wait()
  if (current !== 'demo123') throw new Error('La contraseña actual no es correcta (en el modo de prueba es demo123).')
  if (next.length < 6) throw new Error('La contraseña nueva tiene que tener al menos 6 caracteres.')
}
