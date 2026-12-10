// Los juegos del sitio. El orden y el color de cada uno son fijos en todas las gráficas
// (el color sigue al juego, nunca a su posición en un ranking).
export const GAMES = [
  {
    id: 'sudoku',
    name: 'Sudokazo',
    short: 'Sudoku',
    url: 'https://elsudokazo.com/',
    repo: 'https://github.com/PatricioGallo/sudoku',
    color: 'var(--game-sudoku)',
    tagline: 'Sudoku con niveles, rangos y ranking global.',
    features: ['6 niveles de dificultad', 'Rangos por puntos', 'Juega sin conexión'],
  },
  {
    id: 'truco',
    name: 'El Trucazo',
    short: 'Truco',
    url: 'https://eltrucazo.com/',
    repo: 'https://github.com/PatricioGallo/truco',
    color: 'var(--game-truco)',
    tagline: 'Truco argentino online, contra amigos o la máquina.',
    features: ['Mesas online de 2, 4 y 6', '14 niveles con cartas', 'Ranking y colección'],
  },
  {
    id: 'chinchon',
    name: 'Chinchón',
    short: 'Chinchón',
    url: 'https://patriciogallo.github.io/chinchon/',
    repo: 'https://github.com/PatricioGallo/chinchon',
    color: 'var(--game-chinchon)',
    tagline: 'El clásico de cartas españolas, de 2 a 4 jugadores.',
    features: ['Partidas online', 'Ranking mensual', 'Amigos y avisos'],
  },
]

// Otros productos del estudio (no tienen estadísticas en este sitio)
export const GYM_SOCIAL = {
  name: 'Gym Social',
  url: 'https://gymsocial.com.ar/',
  tagline: 'Tu gymbro digital: rutinas, pesos y progreso, todo en un mismo lugar.',
}

// Dónde te escriben los clientes. Cambialo por tu mail o WhatsApp cuando quieras.
export const CONTACT_URL = 'https://github.com/PatricioGallo'

export const GAME_BY_ID = Object.fromEntries(GAMES.map((g) => [g.id, g]))
export const GAME_IDS = GAMES.map((g) => g.id)
