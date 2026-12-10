// Chequea que los niveles copiados de los juegos den lo mismo que allá.
import assert from 'node:assert/strict'
import { sudokuPoints, sudokuSummary, trucoLevel, TRUCO_LEVEL_MIN } from '../src/levels.js'

// Trucazo: cada escalón cuesta 1,5 veces el anterior, empezando en 50
assert.deepEqual(TRUCO_LEVEL_MIN.slice(0, 5), [0, 50, 125, 238, 407])
assert.equal(trucoLevel(0).level, 1)
assert.equal(trucoLevel(49).level, 1)
assert.equal(trucoLevel(50).level, 2)
assert.equal(trucoLevel(186).level, 3)
assert.equal(trucoLevel(186).card, '6 de basto')
assert.equal(trucoLevel(1e9).level, 14)
assert.equal(trucoLevel(1e9).next, null)

// Sudokazo: puntos por velocidad y precisión
assert.equal(sudokuPoints({ level: 'principiante', seconds: 300 }), 10)
assert.equal(sudokuPoints({ level: 'principiante', seconds: 60 }), 20) // tope x2
assert.equal(sudokuPoints({ level: 'facil', seconds: 480, errors: 2 }), 16)
const s = sudokuSummary([
  { level: 'principiante', seconds: 300, errors: 0, hints_used: 0 },
  { level: 'principiante', seconds: 200, errors: 1, hints_used: 0 },
])
assert.equal(s.wins, 2)
assert.equal(s.clean, 1)
assert.equal(s.levels.principiante.best, 200)
assert.equal(s.unlocked.find((l) => l.id === 'facil').open, true) // 2 ganadas abren Fácil
assert.equal(s.unlocked.find((l) => l.id === 'medio').open, false)
assert.equal(s.rank.label, 'Novato')

console.log('ok: niveles de Sudokazo y El Trucazo')
