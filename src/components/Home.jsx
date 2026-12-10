import { GAMES } from '../games.js'
import { CatMark } from './Logo.jsx'
import { hours, num } from '../format.js'
import { go } from '../router.js'

/** Dibujo simple para cada tarjeta de juego. */
function GameArt({ id }) {
  if (id === 'sudoku')
    return (
      <svg viewBox="0 0 90 90" className="game-art" aria-hidden="true">
        {[0, 1, 2].map((r) => [0, 1, 2].map((c) => <rect key={`${r}${c}`} x={4 + c * 28} y={4 + r * 28} width="26" height="26" rx="4" className="art-cell" />))}
        <text x="17" y="24" className="art-num">5</text>
        <text x="73" y="52" className="art-num">3</text>
        <text x="45" y="80" className="art-num">9</text>
        <text x="17" y="80" className="art-num">1</text>
      </svg>
    )
  const cards = id === 'truco' ? ['1', '7', '3'] : ['5', '6', '7']
  return (
    <svg viewBox="0 0 90 90" className="game-art" aria-hidden="true">
      {cards.map((c, i) => (
        <g key={i} transform={`rotate(${(i - 1) * 14} 45 80)`}>
          <rect x="29" y="14" width="32" height="48" rx="5" className="art-card" />
          <text x="45" y="44" className="art-num" textAnchor="middle">{c}</text>
        </g>
      ))}
    </svg>
  )
}

export default function Home({ user, stats }) {
  const per = stats?.per_game ?? {}
  return (
    <div className="page">
      <section className="hero">
        <div className="hero-text">
          <p className="eyebrow">
            <CatMark size={18} /> Minia Web Designs
          </p>
          <h1>Tres juegos clásicos, una sola cuenta.</h1>
          <p className="lead">
            Jugá Sudoku, Truco y Chinchón desde el celular o la compu. Entrá con tu usuario o con Google y mirá
            cuántas horas jugaste, tus niveles y tu progreso en cada juego.
          </p>
          <div className="hero-actions">
            {user ? (
              <button className="btn primary" onClick={() => go('estadisticas')}>Ver mis estadísticas</button>
            ) : (
              <button className="btn primary" onClick={() => go('entrar')}>Entrar o crear cuenta</button>
            )}
            <a className="btn" href="#juegos">Ver los juegos</a>
          </div>
        </div>
        {stats && (
          <div className="card hero-stats">
            <p className="muted small">Hola, {stats.profile?.first_name || stats.profile?.username}</p>
            <div className="hero-figure">{hours(stats.totals.seconds)}</div>
            <p className="muted">jugadas en total · {num(stats.totals.games)} partidas</p>
            <a href="#/estadisticas" className="link">Ver detalle →</a>
          </div>
        )}
      </section>

      <section id="juegos" className="games-grid">
        {GAMES.map((g) => (
          <article key={g.id} className="card game-card" style={{ '--game': g.color }}>
            <div className="game-top">
              <GameArt id={g.id} />
              <div>
                <h2>{g.name}</h2>
                <p className="muted">{g.tagline}</p>
              </div>
            </div>
            <ul className="features">
              {g.features.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
            {per[g.id] && (
              <p className="game-mine small">
                Vos: <strong>{num(per[g.id].games)}</strong> partidas · <strong>{hours(per[g.id].seconds)}</strong>
              </p>
            )}
            <div className="game-actions">
              <a className="btn primary" href={g.url} target="_blank" rel="noopener">Jugar</a>
              <a className="link small" href={g.url} target="_blank" rel="noopener">{g.url.replace(/^https?:\/\//, '').replace(/\/$/, '')}</a>
            </div>
          </article>
        ))}
      </section>
    </div>
  )
}
