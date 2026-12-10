import { useCallback, useEffect, useMemo, useState } from 'react'
import * as api from '@api'
import { GAMES, GAME_BY_ID, AppIcon } from '../games.jsx'
import { SUDOKU_LEVELS, SUDOKU_LEVEL_LABEL, TRUCO_CARDS, trucoLevel } from '../levels.js'
import { ago, clock, compact, dateLong, dayShort, hours, num, pct } from '../format.js'
import {
  ChartCard, Columns, DataTable, Empty, HBars, LineChart, SegBar, StatTile, WeekHourHeatmap, change, seqStep,
} from '../charts/Charts.jsx'
import Avatar from './Avatar.jsx'
import Loading from './Loading.jsx'
import Messages from './Messages.jsx'
import { readSub } from '../router.js'

const PERIODS = [
  { days: 7, label: '7 días' },
  { days: 30, label: '30 días' },
  { days: 90, label: '90 días' },
  { days: 365, label: '1 año' },
]
const TABS = [
  { id: 'resumen', label: 'Resumen' },
  { id: 'sudoku', label: 'Sudokazo' },
  { id: 'truco', label: 'El Trucazo' },
  { id: 'chinchon', label: 'Chinchón' },
  { id: 'usuarios', label: 'Usuarios' },
  { id: 'mensajes', label: 'Mensajes' },
]
const SERIES = GAMES.map((g) => ({ id: g.id, label: g.short, color: g.color }))
const hoursFmt = (s) => `${compact(s / 3600)} h`
const hoursAxis = (s) => `${(s / 3600).toLocaleString('es-AR', { maximumFractionDigits: 1 })} h`

export default function Admin() {
  const [days, setDays] = useState(30)
  const [tab, setTabState] = useState(() => (TABS.some((t) => t.id === readSub()) ? readSub() : 'resumen'))
  const setTab = (id) => {
    setTabState(id)
    window.history.replaceState(null, '', `#/admin/${id}`)
  }
  // Si se llega desde un aviso (#/admin/mensajes) con la página ya abierta
  useEffect(() => {
    const onHash = () => TABS.some((t) => t.id === readSub()) && setTabState(readSub())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(() => {
    setBusy(true)
    setError('')
    api
      .adminStats(days)
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setBusy(false))
  }, [days])
  useEffect(load, [load])

  return (
    <div className="page admin">
      <div className="admin-head">
        <div>
          <h1>Administración</h1>
          <p className="muted small">
            {data ? `Actualizado ${ago(data.generated_at)} · sin contar los bots del Truco` : 'Estadísticas de todos los juegos'}
          </p>
        </div>
        <div className="filters" role="group" aria-label="Período">
          {PERIODS.map((p) => (
            <button key={p.days} className={`chip ${days === p.days ? 'on' : ''}`} aria-pressed={days === p.days} onClick={() => setDays(p.days)}>
              {p.label}
            </button>
          ))}
          <button className="btn-ghost small" onClick={load} disabled={busy} title="Actualizar">↻ Actualizar</button>
        </div>
      </div>

      <nav className="tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} className={`tab ${tab === t.id ? 'on' : ''}`} onClick={() => setTab(t.id)}>
            {GAME_BY_ID[t.id] && <AppIcon src={GAME_BY_ID[t.id].logo} name="" size={20} />}
            {t.label}
          </button>
        ))}
      </nav>

      {tab === 'mensajes' ? (
        <Messages />
      ) : error ? (
        <div className="card empty-card">
          <p className="error">{error}</p>
          <button className="btn" onClick={load}>Reintentar</button>
        </div>
      ) : !data ? (
        <Loading label="Calculando estadísticas…" />
      ) : (
        <div className={busy ? 'refreshing' : ''}>
          {tab === 'resumen' && <Overview d={data} />}
          {tab === 'sudoku' && <SudokuTab d={data} />}
          {tab === 'truco' && <TrucoTab d={data} />}
          {tab === 'chinchon' && <ChinchonTab d={data} />}
          {tab === 'usuarios' && <UsersTab d={data} />}
        </div>
      )}
    </div>
  )
}

const periodLabel = (d) => (d.days === 365 ? 'en el último año' : `en los últimos ${d.days} días`)
const labelsOf = (d) => d.daily.map((x) => dayShort(x.day))

// ======================================================================= Resumen
function Overview({ d }) {
  const { users: u, totals: t, per_game: pg } = d
  const labels = labelsOf(d)
  const growth = d.growth.length ? d.growth : [{ day: d.daily.at(-1).day, total: u.total }]
  const overlapRows = Object.entries(d.overlap)
    .map(([k, n]) => ({ label: k.split('+').length === 3 ? 'Los tres juegos' : k.split('+').map((g) => GAME_BY_ID[g]?.short ?? g).join(' + '), value: n }))
    .sort((a, b) => b.value - a.value)
  const played = u.total - u.never_played

  return (
    <>
      <section className="kpis kpis-6">
        <StatTile label="Usuarios registrados" value={num(u.total)} hint={`+${num(u.new_period)} ${periodLabel(d)}`} />
        <StatTile label="Nuevos usuarios" value={num(u.new_period)} delta={change(u.new_period, u.new_prev)} />
        <StatTile label="Jugadores activos" value={num(u.active_period)} delta={change(u.active_period, u.active_prev)} />
        <StatTile label="Horas jugadas" value={hoursFmt(t.seconds_period)} delta={change(t.seconds_period, t.seconds_prev)} />
        <StatTile label="Partidas" value={num(t.games_period)} delta={change(t.games_period, t.games_prev)} />
        <StatTile label="Activos hoy" value={num(u.active_today)} hint={`${num(u.active_7)} en 7 días · ${num(u.active_30)} en 30`} />
      </section>

      <div className="grid2">
        <ChartCard
          title="Jugadores activos por día"
          subtitle="Usuarios distintos que jugaron a algo"
          table={{ columns: ['Día', 'Activos', 'Registros'], rows: d.daily.map((x) => [dayShort(x.day), num(x.active), num(x.signups)]) }}
        >
          <LineChart series={[{ id: 'a', label: 'Activos', color: 'var(--series-other)', values: d.daily.map((x) => x.active) }]} labels={labels} area />
        </ChartCard>
        <ChartCard title="Registros por día" subtitle="Cuentas nuevas (con usuario o Google)">
          <Columns data={d.daily.map((x) => ({ label: dayShort(x.day), values: { s: x.signups } }))} series={[{ id: 's', label: 'Registros', color: 'var(--series-other)' }]} />
        </ChartCard>
      </div>

      <ChartCard
        title="Partidas por día"
        subtitle="Por juego, apiladas"
        legend={SERIES}
        table={{ columns: ['Día', ...GAMES.map((g) => g.short), 'Total'], rows: d.daily.map((x) => [dayShort(x.day), ...GAMES.map((g) => num(x.games[g.id])), num(GAMES.reduce((s, g) => s + x.games[g.id], 0))]) }}
      >
        <Columns data={d.daily.map((x) => ({ label: dayShort(x.day), values: x.games }))} series={SERIES} height={240} />
      </ChartCard>

      <div className="grid2">
        <ChartCard
          title="Jugadores por día y juego"
          legend={SERIES.map((s) => ({ ...s, line: true }))}
          table={{ columns: ['Día', ...GAMES.map((g) => g.short)], rows: d.daily.map((x) => [dayShort(x.day), ...GAMES.map((g) => num(x.players[g.id]))]) }}
        >
          <LineChart series={SERIES.map((s) => ({ ...s, values: d.daily.map((x) => x.players[s.id]) }))} labels={labels} />
        </ChartCard>
        <ChartCard
          title="Horas jugadas por día"
          legend={SERIES}
          table={{ columns: ['Día', ...GAMES.map((g) => g.short)], rows: d.daily.map((x) => [dayShort(x.day), ...GAMES.map((g) => hours(x.seconds[g.id]))]) }}
        >
          <Columns data={d.daily.map((x) => ({ label: dayShort(x.day), values: x.seconds }))} series={SERIES} format={hoursAxis} />
        </ChartCard>
      </div>

      <ChartCard title="Comparación entre juegos" subtitle={`Totales históricos y ${periodLabel(d)}`}>
        <DataTable
          columns={['Juego', 'Jugadores', `Activos (${d.days} d)`, 'Activos 7 d', 'Partidas', `Partidas (${d.days} d)`, 'Horas', `Horas (${d.days} d)`, 'Duración media', '% ganadas']}
          rows={GAMES.map((g) => {
            const x = pg[g.id]
            return [
              <span key="n" className="cell-key"><span className="key" style={{ background: g.color }} />{g.name}</span>,
              num(x.players), num(x.players_period), num(x.active_7), num(x.games), num(x.games_period),
              hours(x.seconds), hours(x.seconds_period), x.avg_game_seconds ? clock(x.avg_game_seconds) : '—',
              g.id === 'sudoku' ? '—' : `${pct(x.wins_period, x.games_period)}%`,
            ]
          })}
        />
        <p className="muted small">En Sudoku solo se guardan las partidas ganadas, por eso no hay porcentaje.</p>
      </ChartCard>

      <div className="grid3">
        <ChartCard title="Horas por juego" subtitle={periodLabel(d)}>
          <HBars rows={GAMES.map((g) => ({ label: g.short, value: pg[g.id].seconds_period, color: g.color }))} format={hoursFmt} labelWidth={80} />
        </ChartCard>
        <ChartCard title="Cómo entran" subtitle="Método de ingreso de cada cuenta">
          <SegBar
            parts={[
              { label: 'Google', value: u.google - u.both, color: 'var(--series-other)' },
              { label: 'Usuario y contraseña', value: u.password, color: 'var(--series-5)' },
              { label: 'Ambos', value: u.both, color: 'var(--series-4)', darkText: true },
            ]}
          />
        </ChartCard>
        <ChartCard title="¿Jugaron alguna vez?" subtitle="Cuentas con al menos una partida">
          <SegBar
            parts={[
              { label: 'Jugaron', value: played, color: 'var(--series-other)' },
              { label: 'Nunca jugaron', value: u.never_played, color: 'var(--neutral-fill)' },
            ]}
          />
          <p className="muted small">{num(u.signed_in_7)} cuentas entraron en los últimos 7 días.</p>
        </ChartCard>
      </div>

      <div className="grid2">
        <ChartCard title="Usuarios registrados" subtitle="Total acumulado" table={{ columns: ['Día', 'Total'], rows: growth.map((x) => [dayShort(x.day), num(x.total)]) }}>
          <LineChart series={[{ id: 'u', label: 'Usuarios', color: 'var(--series-other)', values: growth.map((x) => x.total) }]} labels={growth.map((x) => dayShort(x.day))} area />
        </ChartCard>
        <ChartCard title="En qué juegos juega cada usuario" subtitle="Usuarios por combinación de juegos">
          <HBars rows={overlapRows} color="var(--series-other)" labelWidth={170} />
        </ChartCard>
      </div>

      <div className="grid2">
        <ChartCard title="Horarios de juego" subtitle={`Partidas por día y hora, ${periodLabel(d)}`}>
          <WeekHourHeatmap cells={d.heatmap} />
        </ChartCard>
        <ChartCard title="Retención por semana de registro" subtitle="% de cada grupo que jugó en la semana 0, 1, 2… después de registrarse">
          <Cohorts cohorts={d.cohorts} />
        </ChartCard>
      </div>
    </>
  )
}

function Cohorts({ cohorts }) {
  if (!cohorts.length) return <Empty />
  const weeks = Math.max(...cohorts.map((c) => c.retained?.length ?? 0))
  return (
    <div className="table-wrap">
      <table className="data-table cohort">
        <thead>
          <tr>
            <th>Semana</th>
            <th className="num">Usuarios</th>
            {Array.from({ length: weeks }, (_, k) => (
              <th key={k} className="num">S{k}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {cohorts.map((c) => (
            <tr key={c.week}>
              <td>{dayShort(c.week)}</td>
              <td className="num">{num(c.size)}</td>
              {Array.from({ length: weeks }, (_, k) => {
                const v = c.retained?.[k]
                if (v == null) return <td key={k} />
                const p = pct(v, c.size)
                const step = seqStep(p, 100)
                return (
                  <td key={k} className={`num heat heat-${step}`} style={{ background: `var(--seq-${step})` }} title={`${num(v)} de ${num(c.size)}`}>
                    {p}%
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// ======================================================================= por juego
function GameKpis({ d, id, extra = [] }) {
  const x = d.per_game[id]
  return (
    <section className="kpis kpis-6">
      <StatTile accent={GAME_BY_ID[id].color} label="Jugadores (histórico)" value={num(x.players)} />
      <StatTile label={`Activos (${d.days} d)`} value={num(x.players_period)} hint={`${num(x.active_7)} en los últimos 7 días`} />
      <StatTile label={`Partidas (${d.days} d)`} value={num(x.games_period)} hint={`${num(x.games)} en total`} />
      <StatTile label={`Horas (${d.days} d)`} value={hoursFmt(x.seconds_period)} hint={`${hoursFmt(x.seconds)} en total`} />
      {extra.map((e) => (
        <StatTile key={e.label} {...e} />
      ))}
    </section>
  )
}

function GameDaily({ d, id }) {
  const g = GAME_BY_ID[id]
  const labels = labelsOf(d)
  return (
    <div className="grid2">
      <ChartCard
        title="Partidas por día"
        table={{ columns: ['Día', 'Partidas', 'Jugadores', 'Horas'], rows: d.daily.map((x) => [dayShort(x.day), num(x.games[id]), num(x.players[id]), hours(x.seconds[id])]) }}
      >
        <Columns data={d.daily.map((x) => ({ label: dayShort(x.day), values: { [id]: x.games[id] } }))} series={[{ id, label: 'Partidas', color: g.color }]} />
      </ChartCard>
      <ChartCard title="Jugadores por día">
        <LineChart series={[{ id, label: 'Jugadores', color: g.color, values: d.daily.map((x) => x.players[id]) }]} labels={labels} area />
      </ChartCard>
    </div>
  )
}

function TopPlayers({ d, id }) {
  const rows = d.top[id] ?? []
  return (
    <ChartCard title="Jugadores más activos" subtitle={`Por horas jugadas, ${periodLabel(d)}`}>
      {rows.length ? (
        <DataTable
          columns={['Jugador', 'Horas', 'Partidas', 'Ganadas']}
          rows={rows.map((r, i) => [
            <span key="p" className="cell-user"><span className="pos">{i + 1}</span><Avatar url={r.avatar_url} name={r.username} size={24} />{r.username}</span>,
            hours(r.seconds), num(r.games), num(r.wins),
          ])}
        />
      ) : (
        <Empty>Nadie jugó en este período.</Empty>
      )}
    </ChartCard>
  )
}

function SudokuTab({ d }) {
  const lv = Object.fromEntries(d.sudoku.levels.map((l) => [l.level, l]))
  const ordered = SUDOKU_LEVELS.filter((l) => lv[l.id])
  return (
    <>
      <GameKpis d={d} id="sudoku" extra={[{ label: 'Partidas perfectas', value: `${d.sudoku.clean_share ?? 0}%`, hint: 'Sin errores ni pistas' }]} />
      <div className="grid2">
        <ChartCard title="Partidas ganadas por nivel" subtitle={periodLabel(d)}>
          <HBars rows={ordered.map((l) => ({ label: l.label, value: lv[l.id].games }))} color="var(--game-sudoku)" />
        </ChartCard>
        <ChartCard title="Tiempo promedio por nivel" subtitle="Minutos:segundos">
          <HBars rows={ordered.map((l) => ({ label: l.label, value: lv[l.id].avg_seconds, note: [{ label: 'Récord', value: clock(lv[l.id].best_seconds) }] }))} format={clock} color="var(--game-sudoku)" />
        </ChartCard>
      </div>
      <ChartCard title="Detalle por nivel">
        {ordered.length ? (
          <DataTable
            columns={['Nivel', 'Partidas', 'Jugadores', 'Tiempo prom.', 'Récord', 'Errores prom.', 'Pistas prom.']}
            rows={ordered.map((l) => {
              const x = lv[l.id]
              return [SUDOKU_LEVEL_LABEL[l.id], num(x.games), num(x.players), clock(x.avg_seconds), clock(x.best_seconds), x.avg_errors, x.hints]
            })}
          />
        ) : (
          <Empty />
        )}
      </ChartCard>
      <GameDaily d={d} id="sudoku" />
      <TopPlayers d={d} id="sudoku" />
    </>
  )
}

function TrucoTab({ d }) {
  const tr = d.truco
  const levelRows = useMemo(() => {
    const counts = Array(TRUCO_CARDS.length).fill(0)
    for (const p of tr.points) counts[trucoLevel(p).level - 1]++
    return TRUCO_CARDS.map((c, i) => ({ label: `${i + 1} · ${c}`, value: counts[i] })).filter((r, i) => r.value || i < 6)
  }, [tr.points])
  const rooms = tr.rooms ?? {}
  const dev = tr.devices ?? {}
  const devName = { android: 'Android', ios: 'iPhone', desktop: 'Compu', otro: 'Otro' }
  return (
    <>
      <GameKpis
        d={d}
        id="truco"
        extra={[{ label: 'En línea ahora', value: num(tr.online_now), hint: `${num(tr.playing_now)} jugando` }]}
      />
      <div className="grid2">
        <ChartCard title="Jugadores por nivel" subtitle="Todos los que jugaron online">
          <HBars rows={levelRows} color="var(--game-truco)" labelWidth={170} />
        </ChartCard>
        <div className="stack">
          <ChartCard title="Mesas online" subtitle={periodLabel(d)}>
            <SegBar
              parts={[
                { label: 'Terminadas', value: rooms.finished ?? 0, color: 'var(--game-truco)' },
                { label: 'Canceladas', value: rooms.cancelled ?? 0, color: 'var(--neutral-fill)' },
                { label: 'En juego / esperando', value: (rooms.playing ?? 0) + (rooms.waiting ?? 0), color: 'var(--series-other)' },
              ]}
            />
          </ChartCard>
          <ChartCard title="Visitas por dispositivo" subtitle={`${num(tr.visits_period)} visitas de ${num(tr.visitors_period)} personas · ${tr.installed_share ?? 0}% con la app instalada`}>
            <SegBar
              parts={Object.entries(dev)
                .sort((a, b) => b[1] - a[1])
                .map(([k, v], i) => ({ label: devName[k] ?? k, value: v, color: ['var(--series-1)', 'var(--series-other)', 'var(--series-5)', 'var(--neutral-fill)'][Math.min(i, 3)] }))}
            />
          </ChartCard>
        </div>
      </div>
      <GameDaily d={d} id="truco" />
      <TopPlayers d={d} id="truco" />
    </>
  )
}

function ChinchonTab({ d }) {
  const c = d.chinchon ?? {}
  return (
    <>
      <GameKpis
        d={d}
        id="chinchon"
        extra={[{ label: 'Chinchones', value: num(c.chinchones), hint: `${pct(c.chinchones, c.games)}% de las partidas` }]}
      />
      <div className="grid2">
        <ChartCard title="Mesas por cantidad de jugadores" subtitle={periodLabel(d)}>
          <HBars rows={['2', '3', '4'].map((p) => ({ label: `${p} jugadores`, value: c.by_players?.[p] ?? 0 }))} color="var(--game-chinchon)" />
        </ChartCard>
        <ChartCard title="Cómo terminan las partidas" subtitle="Resultado de cada jugador">
          <SegBar
            parts={[
              { label: 'Ganadas', value: c.wins ?? 0, color: 'var(--game-chinchon)' },
              { label: 'Perdidas', value: Math.max(0, (c.games ?? 0) - (c.wins ?? 0) - (c.abandoned ?? 0)), color: 'var(--neutral-fill)' },
              { label: 'Abandonadas', value: c.abandoned ?? 0, color: 'var(--series-5)' },
            ]}
          />
        </ChartCard>
      </div>
      <GameDaily d={d} id="chinchon" />
      <TopPlayers d={d} id="chinchon" />
    </>
  )
}

// ======================================================================= Usuarios
function UsersTab({ d }) {
  const u = d.users
  return (
    <>
      <section className="kpis">
        <StatTile label="Usuarios registrados" value={num(u.total)} />
        <StatTile label="Con Google" value={num(u.google)} hint={`${pct(u.google, u.total)}%`} />
        <StatTile label="Nunca jugaron" value={num(u.never_played)} hint={`${pct(u.never_played, u.total)}% de las cuentas`} upIsGood={false} />
        <StatTile label="Entraron en 7 días" value={num(u.signed_in_7)} />
      </section>
      <ChartCard title="Últimos registros" subtitle="Las 25 cuentas más nuevas">
        <DataTable
          columns={['Usuario', 'Registro', 'Ingreso', 'Juegos', 'Última partida']}
          rows={d.recent_users.map((r) => [
            <span key="u" className="cell-user"><Avatar url={r.avatar_url} name={r.username} size={24} />{r.username}</span>,
            dateLong(r.created_at),
            r.google ? 'Google' : 'Usuario',
            r.games?.length ? (
              <span key="g" className="game-dots">
                {r.games.map((g) => (
                  <span key={g} className="tag"><span className="key" style={{ background: GAME_BY_ID[g]?.color }} />{GAME_BY_ID[g]?.short ?? g}</span>
                ))}
              </span>
            ) : (
              <span className="muted">—</span>
            ),
            r.last_active ? dayShort(r.last_active) : '—',
          ])}
        />
      </ChartCard>
    </>
  )
}
