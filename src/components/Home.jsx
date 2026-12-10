import { useRef } from 'react'
import { GAMES, GYM_SOCIAL, CONTACT_URL } from '../games.js'
import { CatMark } from './Logo.jsx'
import { hours, num } from '../format.js'
import { go } from '../router.js'
import { CountUp, scrollToSection, tilt, useReveal, useScrollProgress } from '../fx.jsx'
import { useInstall } from '../install.js'

/** Dibujo de cada juego (vectorial, toma el color del juego). */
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

const Icon = {
  multi: <path d="M7 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm10 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM2 19c0-3 2.5-5 5-5s5 2 5 5m0 0c0-3 2.5-5 5-5s5 2 5 5" />,
  install: <path d="M12 3v12m0 0-4.5-4.5M12 15l4.5-4.5M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />,
  data: <path d="M4 20V10m6 10V4m6 16v-7m6 7H2" />,
  design: <path d="M12 3l2.6 5.6L20 9.3l-4 4 1 5.7-5-2.8-5 2.8 1-5.7-4-4 5.4-.7L12 3Z" />,
  cloud: <path d="M7 18h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6 9.5 4.25 4.25 0 0 0 7 18Zm5-6v6m-2.5-2.5L12 18l2.5-2.5" />,
  code: <path d="m8 7-5 5 5 5m8-10 5 5-5 5M14 4l-4 16" />,
}
function Ico({ name }) {
  return (
    <span className="b-icon">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {Icon[name]}
      </svg>
    </span>
  )
}

const MARQUEE = [
  'Multijugador en tiempo real',
  'Instalables como app',
  'Rankings globales',
  'Diseño a medida',
  'Juega sin conexión',
  'Entrá con Google',
  'Estadísticas en vivo',
  'Hecho en Argentina',
]

const MANIFESTO =
  'No hacemos páginas. Hacemos *lugares* a los que la gente *vuelve* todos los días para *jugar*, *competir* y *ganar*.'

function Manifesto() {
  const ref = useRef(null)
  const p = useScrollProgress(ref)
  const words = MANIFESTO.split(' ')
  const lit = Math.round(p * words.length * 1.15)
  return (
    <section className="l-section manifesto" ref={ref} aria-label="Manifiesto">
      <div className="manifesto-sticky">
        <span className="kicker">Manifiesto</span>
        <p style={{ marginTop: 20 }}>
          {words.map((w, i) => {
            const hl = w.startsWith('*')
            return (
              <span key={i}>
                <span className={`w ${i < lit ? 'lit' : ''} ${hl ? 'hl' : ''}`}>{w.replaceAll('*', '')}</span>{' '}
              </span>
            )
          })}
        </p>
      </div>
    </section>
  )
}

function Reactor() {
  return (
    <div className="reactor" aria-hidden="true">
      <span className="ring-a" />
      <span className="ring-b" />
      <span className="ring-c" />
      <span className="core" />
      <span className="orbit" />
      <span className="orbit o2" />
    </div>
  )
}

export default function Home({ user, stats }) {
  const root = useRef(null)
  useReveal(root)
  const { available, install } = useInstall()
  const per = stats?.per_game ?? {}

  return (
    <div className="landing" ref={root}>
      {/* ---------- héroe ---------- */}
      <section className="l-hero">
        <Reactor />
        <div className="hero-cat reveal">
          <CatMark size={130} />
        </div>
        <span className="kicker reveal" style={{ '--d': '0.1s' }}>Estudio de desarrollo web · Juegos</span>
        <h1 className="l-title huge reveal" style={{ '--d': '0.2s' }}>
          <span className="chrome">Juegos que se sienten</span>
          <br />
          <span className="glitch grad" data-text="del futuro.">del futuro.</span>
        </h1>
        <p className="l-lead reveal" style={{ '--d': '0.35s' }}>
          En Minia Web Designs diseñamos y programamos experiencias web que se juegan como apps: rápidas, online, en
          tiempo real y en cualquier pantalla. Sin descargas. Sin vueltas. Abrís y jugás.
        </p>
        <div className="hero-actions reveal" style={{ '--d': '0.5s' }}>
          <span className="glow-wrap">
            <button className="btn primary big" onClick={() => scrollToSection('juegos')}>Ver los juegos</button>
          </span>
          {user ? (
            <button className="btn big" onClick={() => go('estadisticas')}>Mis estadísticas</button>
          ) : (
            <button className="btn big" onClick={() => scrollToSection('contacto')}>Quiero mi proyecto</button>
          )}
        </div>
        <span className="scroll-cue" aria-hidden="true" />
      </section>

      {/* ---------- cinta ---------- */}
      <div className="marquee" aria-hidden="true">
        <div className="marquee-track">
          {[...MARQUEE, ...MARQUEE].map((m, i) => (
            <span key={i}>{m}</span>
          ))}
        </div>
      </div>

      {/* ---------- tu cuenta ---------- */}
      {stats && (
        <section className="l-section tight">
          <div className="card me-strip reveal">
            <div>
              <span className="kicker">Tu cuenta</span>
              <p className="muted" style={{ marginTop: 8 }}>Hola, {stats.profile?.first_name || stats.profile?.username}. Llevás jugado</p>
              <div className="hero-figure">{hours(stats.totals.seconds)}</div>
              <p className="muted">{num(stats.totals.games)} partidas en los tres juegos</p>
            </div>
            <button className="btn primary" onClick={() => go('estadisticas')}>Ver todo mi progreso →</button>
          </div>
        </section>
      )}

      {/* ---------- manifiesto ---------- */}
      <Manifesto />

      {/* ---------- cifras ---------- */}
      <section className="l-section tight">
        <div className="l-center">
          <span className="kicker reveal">En vivo hoy</span>
          <h2 className="l-title reveal">
            Un ecosistema <span className="grad">que no se apaga</span>
          </h2>
        </div>
        <div className="big-facts">
          {[
            { v: 4, s: '', l: 'productos online, funcionando ahora mismo' },
            { v: 3, s: '', l: 'juegos con una sola cuenta para todos' },
            { v: 24, s: '/7', l: 'mesas abiertas y rankings en movimiento' },
            { v: 0, s: '', l: 'descargas obligatorias: se juega desde el navegador' },
          ].map((f, i) => (
            <div key={f.l} className="card fact reveal" style={{ '--d': `${i * 0.08}s` }}>
              <div className="fact-value grad">
                <CountUp to={f.v} suffix={f.s} />
              </div>
              <p className="fact-label">{f.l}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- estudio ---------- */}
      <section className="l-section" id="estudio">
        <span className="kicker reveal">El estudio</span>
        <h2 className="l-title reveal">
          Desarrollo web <span className="grad">nivel videojuego</span>.
        </h2>
        <p className="l-lead reveal">
          Somos especialistas en juegos para la web, pero hacemos todo lo que una idea necesita para salir al mundo:
          diseño, programación, servidores, cuentas de usuario y datos.
        </p>
        <div className="bento">
          <article className="card b-wide reveal">
            <Ico name="multi" />
            <h3>Juegos multijugador</h3>
            <p>Mesas online en tiempo real, salas privadas con amigos, bots que juegan como personas y rankings que hacen que nadie quiera irse.</p>
            <div className="b-visual" aria-hidden="true">
              <div className="eq">
                {Array.from({ length: 24 }, (_, i) => (
                  <i key={i} style={{ animationDelay: `${(i % 7) * -0.2}s`, animationDuration: `${1 + (i % 5) * 0.22}s` }} />
                ))}
              </div>
            </div>
          </article>
          <article className="card b-small reveal" style={{ '--d': '0.08s' }}>
            <Ico name="install" />
            <h3>Apps instalables</h3>
            <p>Se instalan desde el navegador en Android, iPhone y la compu, con ícono propio y pantalla completa.</p>
            {available && (
              <button className="btn small" onClick={install} style={{ marginTop: 'auto', alignSelf: 'flex-start' }}>
                Probalo: instalá esta página
              </button>
            )}
          </article>
          <article className="card b-mid reveal">
            <Ico name="data" />
            <h3>Datos y estadísticas</h3>
            <p>Cada partida se convierte en datos: horas, niveles, rachas y paneles de control para tomar decisiones con números reales.</p>
            <div className="b-visual" aria-hidden="true">
              <svg className="pulse-line" viewBox="0 0 300 110" preserveAspectRatio="none">
                <path d="M0 80 L40 78 L60 60 L80 84 L110 40 L135 70 L160 30 L190 62 L215 20 L240 50 L270 36 L300 44" />
              </svg>
            </div>
          </article>
          <article className="card b-mid reveal" style={{ '--d': '0.08s' }}>
            <Ico name="design" />
            <h3>Diseño que impacta</h3>
            <p>Identidad visual, animaciones y una interfaz que se siente premium en cada pixel, del celu al monitor gigante.</p>
            <div className="b-visual" aria-hidden="true">
              <div className="devices">
                <i className="d1" />
                <i className="d2" />
                <i className="d3" />
              </div>
            </div>
          </article>
          <article className="card b-small reveal">
            <Ico name="cloud" />
            <h3>Nube y cuentas</h3>
            <p>Login con Google, bases de datos seguras y servidores que crecen con tu comunidad.</p>
          </article>
          <article className="card b-wide reveal" style={{ '--d': '0.08s' }}>
            <Ico name="code" />
            <h3>Y todo lo que imagines</h3>
            <p>Redes sociales, sistemas de gestión, tiendas online, apps para el celular. Si se puede imaginar, se puede programar, y lo hacemos con la misma obsesión por el detalle que ponemos en nuestros juegos.</p>
          </article>
        </div>
      </section>

      {/* ---------- juegos ---------- */}
      <section className="l-section" id="juegos">
        <div className="l-center">
          <span className="kicker reveal">Nuestros juegos</span>
          <h2 className="l-title reveal">
            Clásicos de siempre. <span className="grad">Tecnología de mañana.</span>
          </h2>
          <p className="l-lead reveal">Gratis, online y con una sola cuenta para los tres. Entrá, jugá y mirá cómo crecen tus estadísticas.</p>
        </div>
        <div className="showcase">
          {GAMES.map((g) => (
            <article key={g.id} className="card show-row reveal" style={{ '--game': g.color }} {...tilt}>
              <div className="show-art">
                <GameArt id={g.id} />
              </div>
              <div className="show-body">
                <h3>{g.name}</h3>
                <p className="tagline">{g.tagline}</p>
                <div className="specs">
                  {g.features.map((f) => (
                    <div key={f} className="spec">{f}</div>
                  ))}
                </div>
                {per[g.id] && (
                  <p className="show-mine">
                    Vos: <strong>{num(per[g.id].games)}</strong> partidas · <strong>{hours(per[g.id].seconds)}</strong> jugadas
                  </p>
                )}
                <div className="show-actions">
                  <span className="glow-wrap">
                    <a className="btn primary" href={g.url} target="_blank" rel="noopener">Jugar ahora</a>
                  </span>
                  <a className="link small" href={g.url} target="_blank" rel="noopener">
                    {g.url.replace(/^https?:\/\//, '').replace(/\/$/, '')}
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* ---------- Gym Social ---------- */}
      <section className="l-section gym" id="gym">
        <div className="card gym-card reveal">
          <div style={{ position: 'relative', zIndex: 1 }}>
            <span className="kicker">Más allá de los juegos</span>
            <h2 className="l-title">
              {GYM_SOCIAL.name}. Tu <span className="accent">gymbro</span> digital.
            </h2>
            <p className="l-lead">
              La red social del gimnasio. Armá tus rutinas, registrá cada peso que levantás y mirá cómo progresás semana
              a semana, todo desde el celular.
            </p>
            <ul className="gym-list">
              <li><span><strong>Rutinas a tu medida</strong>, por semana y por día.</span></li>
              <li><span><strong>Registro de pesos</strong> de cada ejercicio, sin perder nunca el historial.</span></li>
              <li><span><strong>Progreso visual</strong> para ver en qué ejercicios más avanzaste.</span></li>
              <li><span><strong>Comunidad</strong>: muy pronto, gimnasios conectados y logros compartidos.</span></li>
            </ul>
            <a className="btn primary big" href={GYM_SOCIAL.url} target="_blank" rel="noopener">Conocer Gym Social</a>
          </div>
          <div className="phone" aria-hidden="true">
            <div className="phone-screen">
              <span className="ph-title">Tu semana</span>
              <div className="ph-week">
                {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d, i) => (
                  <span key={i} className={[0, 2, 3, 5].includes(i) ? 'on' : ''}>{d}</span>
                ))}
              </div>
              <div className="ph-ex"><span>Press de banca</span><b>4×8</b></div>
              <div className="ph-ex"><span>Sentadilla</span><b>4×10</b></div>
              <div className="ph-ex"><span>Peso muerto</span><b>3×6</b></div>
              <div className="ph-chart">
                <svg viewBox="0 0 200 80" preserveAspectRatio="none">
                  <path d="M6 66 L36 60 L64 62 L92 48 L120 44 L148 30 L176 22 L194 14" />
                </svg>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- proceso ---------- */}
      <section className="l-section">
        <span className="kicker reveal">Cómo trabajamos</span>
        <h2 className="l-title reveal">
          De la idea <span className="grad">a tu bolsillo</span>.
        </h2>
        <div className="steps">
          {[
            ['Idea', 'Nos contás qué querés lograr y lo bajamos a tierra: público, mecánicas y objetivos.'],
            ['Diseño', 'Prototipos y una identidad visual que no se olvida, pensada para enganchar desde el primer toque.'],
            ['Desarrollo', 'Programamos, probamos y publicamos. Web, app instalable, servidores y cuentas, todo incluido.'],
            ['Lanzamiento', 'Medimos cada partida y cada visita, y seguimos mejorando con datos reales.'],
          ].map(([t, d], i) => (
            <div key={t} className="step reveal" style={{ '--d': `${i * 0.1}s` }}>
              <div className="step-num">{String(i + 1).padStart(2, '0')}</div>
              <h3>{t}</h3>
              <p>{d}</p>
            </div>
          ))}
        </div>
        <div className="stack-row reveal">
          {['React', 'Vite', 'TypeScript', 'Supabase', 'PostgreSQL', 'Tiempo real', 'PWA', 'Swift', 'GitHub Actions'].map((s) => (
            <span key={s} className="stack-chip">{s}</span>
          ))}
        </div>
      </section>

      {/* ---------- contacto ---------- */}
      <section className="l-section" id="contacto">
        <div className="card final-cta reveal">
          <span className="kicker">Tu próximo proyecto</span>
          <h2 className="l-title huge" style={{ fontSize: 'clamp(2.2rem, 6.5vw, 5.4rem)' }}>
            ¿Tenés una idea?
            <br />
            <span className="grad">La hacemos jugable.</span>
          </h2>
          <p className="l-lead" style={{ margin: '0 auto 30px' }}>
            Juegos, apps, redes sociales o lo que se te ocurra. Contanos tu idea y la convertimos en algo que la gente
            quiera usar todos los días.
          </p>
          <div className="hero-actions" style={{ marginTop: 0 }}>
            <span className="glow-wrap">
              <a className="btn primary big" href={CONTACT_URL} target="_blank" rel="noopener">Hablemos</a>
            </span>
            {!user && <button className="btn big" onClick={() => go('entrar')}>Crear mi cuenta de jugador</button>}
          </div>
        </div>
      </section>
    </div>
  )
}
