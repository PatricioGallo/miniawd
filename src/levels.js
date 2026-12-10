// Niveles y rangos de cada juego, con las mismas reglas que usan los juegos:
//  - Sudokazo: src/levels.js del repo sudoku
//  - El Trucazo: src/server/ranking.js del repo truco
// Si cambian allá, hay que actualizarlos acá.

// ---------- Sudokazo ----------
export const SUDOKU_LEVELS = [
  { id: 'principiante', label: 'Principiante' },
  { id: 'facil', label: 'Fácil' },
  { id: 'medio', label: 'Medio' },
  { id: 'dificil', label: 'Difícil' },
  { id: 'experto', label: 'Experto' },
  { id: 'maestro', label: 'Maestro' },
]
export const SUDOKU_LEVEL_LABEL = Object.fromEntries(SUDOKU_LEVELS.map((l) => [l.id, l.label]))

// Partidas ganadas en el nivel anterior para abrir cada nivel
export const UNLOCK_WINS = { facil: 2, medio: 5, dificil: 7, experto: 10, maestro: 12 }

export const SCORING = {
  principiante: { base: 10, par: 5 * 60 },
  facil: { base: 20, par: 8 * 60 },
  medio: { base: 40, par: 12 * 60 },
  dificil: { base: 80, par: 18 * 60 },
  experto: { base: 160, par: 25 * 60 },
  maestro: { base: 320, par: 35 * 60 },
}

const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x))

export function sudokuPoints({ level, seconds, errors = 0, hints_used = 0 }) {
  const { base, par } = SCORING[level] ?? SCORING.principiante
  const speed = clamp(par / Math.max(1, seconds), 0.5, 2)
  const accuracy = clamp(1 - 0.1 * errors - 0.2 * hints_used, 0.2, 1)
  return Math.round(base * speed * accuracy)
}

export const SUDOKU_RANKS = [
  { id: 'novato', label: 'Novato', points: 0 },
  { id: 'aprendiz', label: 'Aprendiz', points: 100 },
  { id: 'avanzado', label: 'Avanzado', points: 500 },
  { id: 'maestro', label: 'Maestro', points: 2500 },
  { id: 'gran-maestro', label: 'Gran maestro', points: 12500 },
  { id: 'leyenda', label: 'Leyenda', points: 62500 },
]

/** Resumen de Sudokazo a partir de las partidas ganadas. */
export function sudokuSummary(results = []) {
  const levels = {}
  let points = 0
  let clean = 0
  for (const r of results) {
    const p = sudokuPoints(r)
    const s = (levels[r.level] ??= { wins: 0, best: r.seconds, total: 0, errors: 0, points: 0 })
    s.wins++
    s.total += r.seconds
    s.errors += r.errors ?? 0
    s.points += p
    if (r.seconds < s.best) s.best = r.seconds
    points += p
    if (!r.errors && !r.hints_used) clean++
  }
  let rank = SUDOKU_RANKS[0]
  for (const r of SUDOKU_RANKS) if (points >= r.points) rank = r
  const next = SUDOKU_RANKS[SUDOKU_RANKS.indexOf(rank) + 1] ?? null
  const unlocked = SUDOKU_LEVELS.map((l, i) => {
    const need = UNLOCK_WINS[l.id] ?? 0
    const prev = SUDOKU_LEVELS[i - 1]?.id
    const done = Math.min(levels[prev]?.wins ?? 0, need)
    return { ...l, need, done, open: !need || (levels[l.id]?.wins ?? 0) > 0 || done >= need }
  })
  return {
    points,
    wins: results.length,
    clean,
    levels,
    rank,
    next,
    progress: next ? (points - rank.points) / (next.points - rank.points) : 1,
    unlocked,
  }
}

// ---------- El Trucazo ----------
export const TRUCO_CARDS = [
  '4 de copas', '5 de oro', '6 de basto', '7 de copas', 'Sota de oro', 'Caballo de basto', 'Rey de espada',
  'Ancho de copas', '2 de basto', '3 de oro', '7 de oro', '7 de espada', 'Ancho de basto', 'Ancho de espada',
]
export const TRUCO_MAX_LEVEL = TRUCO_CARDS.length
export const TRUCO_LEVEL_MIN = TRUCO_CARDS.reduce((acc, _, i) => {
  acc.push(i === 0 ? 0 : acc[i - 1] + Math.round(50 * 1.5 ** (i - 1)))
  return acc
}, [])

export function trucoLevel(points = 0) {
  let level = 1
  while (level < TRUCO_MAX_LEVEL && points >= TRUCO_LEVEL_MIN[level]) level++
  const min = TRUCO_LEVEL_MIN[level - 1]
  const next = level < TRUCO_MAX_LEVEL ? TRUCO_LEVEL_MIN[level] : null
  return { level, card: TRUCO_CARDS[level - 1], points, min, next, progress: next ? (points - min) / (next - min) : 1 }
}
