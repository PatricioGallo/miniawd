import { useMemo } from 'react'
import { GAMES, GAME_BY_ID, AppIcon } from '../games.jsx'
import { SUDOKU_LEVEL_LABEL, sudokuSummary, trucoLevel, TRUCO_MAX_LEVEL } from '../levels.js'
import { addDays, clock, dateLong, dayShort, hours, num, pct, todayAR } from '../format.js'
import { CalendarHeatmap, ChartCard, Columns, Empty, HBars, LineChart, Meter, SegBar, StatTile, WeekHourHeatmap } from '../charts/Charts.jsx'
import Avatar from './Avatar.jsx'
import Loading from './Loading.jsx'

const mondayOf = (iso) => {
  const d = new Date(`${iso}T00:00:00Z`)
  return addDays(iso, -((d.getUTCDay() + 6) % 7))
}
const hoursFmt = (s) => `${(s / 3600).toLocaleString('es-AR', { maximumFractionDigits: 1 })} h`

export default function MyStats({ stats, error, reload }) {
  const today = todayAR()
  const derived = useMemo(() => {
    if (!stats) return null
    // minutos por día (todos los juegos) para el calendario
    const perDay = {}
    for (const d of stats.by_day) perDay[d.day] = (perDay[d.day] ?? 0) + Math.round(d.seconds / 60) + (d.seconds ? 0 : d.games)
    // horas por semana y juego, últimas 12 semanas
    const lastMon = mondayOf(today)
    const weeks = Array.from({ length: 12 }, (_, i) => addDays(lastMon, -7 * (11 - i)))
    const byWeek = Object.fromEntries(weeks.map((w) => [w, { sudoku: 0, truco: 0, chinchon: 0 }]))
    for (const d of stats.by_day) {
      const w = mondayOf(d.day)
      if (byWeek[w]) byWeek[w][d.game] += d.seconds
    }
    return {
      perDay,
      weekly: weeks.map((w) => ({ label: dayShort(w), values: byWeek[w] })),
      sudoku: sudokuSummary(stats.sudoku),
      truco: trucoLevel(stats.truco?.rating?.points ?? 0),
    }
  }, [stats, today])

  if (error)
    return (
      <div className="page narrow">
        <div className="card empty-card">
          <h2>No se pudieron cargar tus estadísticas</h2>
          <p className="error">{error}</p>
          <button className="btn" onClick={reload}>Reintentar</button>
        </div>
      </div>
    )
  if (!stats || !derived) return <Loading label="Cargando tus estadísticas…" />

  const { profile, totals, per_game: per, truco, chinchon } = stats
  const name = [profile?.first_name, profile?.last_name].filter(Boolean).join(' ') || profile?.username
  const series = GAMES.map((g) => ({ id: g.id, label: g.short, color: g.color }))
  const t = derived.truco
  const s = derived.sudoku
  const noGames = !totals.games && !totals.seconds

  return (
    <div className="page">
      <section className="profile-head">
        <Avatar url={profile?.avatar_url} name={name} size={64} />
        <div>
          <h1>{name}</h1>
          <p className="muted">
            @{profile?.username} · jugando desde {dateLong(profile?.created_at)}
          </p>
        </div>
      </section>

      {noGames ? (
        <div className="card empty-card">
          <h2>Todavía no jugaste</h2>
          <p className="muted">Cuando juegues con esta cuenta en cualquiera de los juegos, acá vas a ver tus horas, niveles y progreso.</p>
          <div className="row-actions">
            {GAMES.map((g) => (
              <a key={g.id} className="btn" href={g.url} target="_blank" rel="noopener">Jugar {g.short}</a>
            ))}
          </div>
        </div>
      ) : (
        <>
          <section className="kpis">
            <div className="tile hero-tile">
              <div className="tile-label">Tiempo jugado</div>
              <div className="hero-figure">{hours(totals.seconds)}</div>
              <div className="muted small">en los tres juegos</div>
            </div>
            <StatTile label="Partidas" value={num(totals.games)} hint={`${pct(totals.wins, totals.games)}% ganadas`} />
            <StatTile label="Días jugados" value={num(totals.active_days)} hint={totals.last_at ? `Última vez: ${dateLong(totals.last_at)}` : null} />
            <StatTile label="Racha actual" value={`${num(totals.streak_days)} ${totals.streak_days === 1 ? 'día' : 'días'}`} hint="Días seguidos jugando" />
          </section>

          <ChartCard
            title="Tiempo por juego"
            subtitle="Cómo se reparten tus horas"
            table={{ columns: ['Juego', 'Horas', 'Partidas', 'Ganadas'], rows: GAMES.map((g) => [g.name, hours(per[g.id]?.seconds), num(per[g.id]?.games), num(per[g.id]?.wins)]) }}
          >
            <SegBar parts={GAMES.map((g) => ({ label: g.name, value: per[g.id]?.seconds ?? 0, color: g.color }))} format={hours} />
          </ChartCard>

          <section className="game-stats">
            {/* ---------- Sudokazo ---------- */}
            <article className="card game-stat" style={{ '--game': GAME_BY_ID.sudoku.color }}>
              <header className="game-stat-head">
                <h2 className="with-icon"><AppIcon src={GAME_BY_ID.sudoku.logo} name="" size={30} />Sudokazo</h2>
                <a className="link small" href={GAME_BY_ID.sudoku.url} target="_blank" rel="noopener">Jugar →</a>
              </header>
              {s.wins ? (
                <>
                  <div className="level-line">
                    <span className="badge">{s.rank.label}</span>
                    <span className="muted small">{num(s.points)} puntos</span>
                  </div>
                  <Meter value={s.progress} color="var(--game-sudoku)" label="Progreso al próximo rango" />
                  <p className="muted small">{s.next ? `Faltan ${num(s.next.points - s.points)} puntos para ${s.next.label}` : 'Rango máximo alcanzado'}</p>
                  <dl className="mini-stats">
                    <div><dt>Ganadas</dt><dd>{num(s.wins)}</dd></div>
                    <div><dt>Perfectas</dt><dd>{num(s.clean)}</dd></div>
                    <div><dt>Horas</dt><dd>{hours(per.sudoku?.seconds)}</dd></div>
                  </dl>
                  <h4>Niveles</h4>
                  <ul className="levels">
                    {s.unlocked.map((l) => {
                      const lv = s.levels[l.id]
                      return (
                        <li key={l.id} className={l.open ? '' : 'locked'}>
                          <span>{l.open ? '' : '🔒 '}{l.label}</span>
                          <span className="muted small">
                            {lv ? `${num(lv.wins)} ganadas · récord ${clock(lv.best)}` : l.open ? 'sin jugar' : `${l.done}/${l.need} para abrir`}
                          </span>
                        </li>
                      )
                    })}
                  </ul>
                </>
              ) : (
                <Empty>Todavía no ganaste partidas de Sudoku.</Empty>
              )}
            </article>

            {/* ---------- El Trucazo ---------- */}
            <article className="card game-stat" style={{ '--game': GAME_BY_ID.truco.color }}>
              <header className="game-stat-head">
                <h2 className="with-icon"><AppIcon src={GAME_BY_ID.truco.logo} name="" size={30} />El Trucazo</h2>
                <a className="link small" href={GAME_BY_ID.truco.url} target="_blank" rel="noopener">Jugar →</a>
              </header>
              {truco?.rating || per.truco?.seconds ? (
                <>
                  <div className="level-line">
                    <span className="badge">Nivel {t.level} · {t.card}</span>
                    <span className="muted small">{num(t.points)} puntos</span>
                  </div>
                  <Meter value={t.progress} color="var(--game-truco)" label="Progreso al próximo nivel" />
                  <p className="muted small">{t.next != null ? `Faltan ${num(t.next - t.points)} puntos para el nivel ${t.level + 1} de ${TRUCO_MAX_LEVEL}` : 'Nivel máximo alcanzado'}</p>
                  <dl className="mini-stats">
                    <div><dt>Online</dt><dd>{num(truco?.rating?.games)}</dd></div>
                    <div><dt>Ganadas</dt><dd>{pct(truco?.rating?.wins, truco?.rating?.games)}%</dd></div>
                    <div><dt>Ranking</dt><dd>{truco?.rating ? `#${num(truco.position)}` : '—'}</dd></div>
                    <div><dt>Racha</dt><dd>{truco?.rating?.streak > 0 ? `${truco.rating.streak} G` : truco?.rating?.streak < 0 ? `${-truco.rating.streak} P` : '—'}</dd></div>
                    <div><dt>Horas</dt><dd>{hours(per.truco?.seconds)}</dd></div>
                  </dl>
                  {truco?.rating && <p className="muted small">Puesto {num(truco.position)} de {num(truco.players)} jugadores con partidas online.</p>}
                </>
              ) : (
                <Empty>Todavía no jugaste al Truco con esta cuenta.</Empty>
              )}
            </article>

            {/* ---------- Chinchón ---------- */}
            <article className="card game-stat" style={{ '--game': GAME_BY_ID.chinchon.color }}>
              <header className="game-stat-head">
                <h2 className="with-icon"><AppIcon src={GAME_BY_ID.chinchon.logo} name="" size={30} />Chinchón</h2>
                <a className="link small" href={GAME_BY_ID.chinchon.url} target="_blank" rel="noopener">Jugar →</a>
              </header>
              {chinchon?.played ? (
                <>
                  <div className="level-line">
                    <span className="badge">{chinchon.position ? `#${num(chinchon.position)} en el ranking` : 'Sin ranking'}</span>
                    <span className="muted small">{num(chinchon.points)} puntos</span>
                  </div>
                  <Meter value={chinchon.wins / chinchon.played} color="var(--game-chinchon)" label="Porcentaje de victorias" />
                  <p className="muted small">Ganaste {pct(chinchon.wins, chinchon.played)}% de las partidas</p>
                  <dl className="mini-stats">
                    <div><dt>Partidas</dt><dd>{num(chinchon.played)}</dd></div>
                    <div><dt>Ganadas</dt><dd>{num(chinchon.wins)}</dd></div>
                    <div><dt>Chinchones</dt><dd>{num(chinchon.chinchones)}</dd></div>
                    <div><dt>Abandonos</dt><dd>{num(chinchon.abandoned)}</dd></div>
                    <div><dt>Horas</dt><dd>{hours(per.chinchon?.seconds)}</dd></div>
                  </dl>
                  {Object.keys(chinchon.by_players ?? {}).length > 0 && (
                    <p className="muted small">
                      Mesas: {Object.entries(chinchon.by_players).map(([p, n]) => `${num(n)} de ${p}`).join(' · ')}
                    </p>
                  )}
                </>
              ) : (
                <Empty>Todavía no jugaste al Chinchón con esta cuenta.</Empty>
              )}
            </article>
          </section>

          <ChartCard title="Tu actividad" subtitle="Minutos jugados por día, último año">
            <CalendarHeatmap days={derived.perDay} end={today} weeks={53} />
          </ChartCard>

          <div className="grid2">
            <ChartCard
              title="Horas por semana"
              subtitle="Últimas 12 semanas, por juego"
              legend={series}
              table={{ columns: ['Semana', ...GAMES.map((g) => g.short)], rows: derived.weekly.map((w) => [w.label, ...GAMES.map((g) => hoursFmt(w.values[g.id]))]) }}
            >
              <Columns data={derived.weekly} series={series} format={hoursFmt} />
            </ChartCard>

            <ChartCard
              title="Puntos en El Trucazo"
              subtitle="Después de cada partida online"
              table={truco?.log?.length ? { columns: ['Fecha', 'Cambio', 'Puntos'], rows: [...truco.log].reverse().map((l) => [dateLong(l.at), (l.delta > 0 ? '+' : '') + l.delta, num(l.points)]) } : null}
            >
              {truco?.log?.length > 1 ? (
                <LineChart
                  series={[{ id: 'truco', label: 'Puntos', color: 'var(--game-truco)', values: truco.log.map((l) => l.points) }]}
                  labels={truco.log.map((l) => dayShort(l.at.slice(0, 10)))}
                  area
                />
              ) : (
                <Empty>Jugá partidas online para ver tu evolución.</Empty>
              )}
            </ChartCard>
          </div>

          <div className="grid2">
            <ChartCard title="Cuándo jugás" subtitle="Partidas por día de la semana y hora">
              <WeekHourHeatmap cells={stats.by_hour} />
            </ChartCard>
            <ChartCard
              title="Récords de Sudoku"
              subtitle="Mejor tiempo por nivel"
              table={s.wins ? { columns: ['Nivel', 'Ganadas', 'Récord', 'Promedio', 'Errores prom.'], rows: Object.entries(s.levels).map(([k, v]) => [SUDOKU_LEVEL_LABEL[k] ?? k, num(v.wins), clock(v.best), clock(v.total / v.wins), (v.errors / v.wins).toFixed(1)]) } : null}
            >
              <HBars
                rows={s.unlocked.filter((l) => s.levels[l.id]).map((l) => ({ label: l.label, value: s.levels[l.id].best, note: [{ label: 'Promedio', value: clock(s.levels[l.id].total / s.levels[l.id].wins) }, { label: 'Ganadas', value: num(s.levels[l.id].wins) }] }))}
                format={clock}
                color="var(--game-sudoku)"
              />
            </ChartCard>
          </div>
        </>
      )}
      <p className="muted small footnote">
        Las horas de Truco las mide la app mientras jugás (incluye partidas contra la máquina). En Sudoku se suma el tiempo de
        cada partida ganada, y en Chinchón la duración de cada mesa.
      </p>
    </div>
  )
}
