// Gráficos en SVG, sin librerías. Reglas comunes:
//  - marcas finas: líneas de 2px, barras de hasta 24px con punta redondeada de 4px
//  - grilla y ejes en líneas finas y sólidas, en gris
//  - el color de cada juego es fijo (var(--game-*)); el texto nunca usa el color de la serie
//  - tooltip al pasar el mouse en todo gráfico y tabla equivalente con "Ver tabla"
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { num } from '../format.js'

// ---------------------------------------------------------------- utilidades
export function useWidth() {
  const ref = useRef(null)
  const [w, setW] = useState(0)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    setW(el.clientWidth)
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, w]
}

/** Escala "linda": máximo redondeado y marcas cada paso. */
export function niceTicks(max, count = 4) {
  if (!(max > 0)) return { max: 1, ticks: [0, 1] }
  const raw = max / count
  const mag = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw)
  const top = Math.ceil(max / step) * step
  const ticks = []
  for (let v = 0; v <= top + step / 2; v += step) ticks.push(Math.round(v * 1e6) / 1e6)
  return { max: top, ticks }
}

/** Marca del eje X: cada `every`, siempre la última, sin pisar la anterior. */
const showTick = (i, n, every) => i === n - 1 || (i % every === 0 && (i === 0 || n - 1 - i >= every / 2))

/** Barra vertical con punta redondeada arriba y base recta. */
function topRounded(x, y, w, h, r = 4) {
  if (h <= 0) return ''
  r = Math.min(r, w / 2, h)
  return `M${x},${y + h} V${y + r} Q${x},${y} ${x + r},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${y + h} Z`
}
/** Barra horizontal con punta redondeada a la derecha. */
function rightRounded(x, y, w, h, r = 4) {
  if (w <= 0) return ''
  r = Math.min(r, h / 2, w)
  return `M${x},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${y + h - r} Q${x + w},${y + h} ${x + w - r},${y + h} H${x} Z`
}

// ---------------------------------------------------------------- tooltip
function Tooltip({ tip }) {
  if (!tip) return null
  return (
    <div className="tip" style={{ left: tip.x, top: tip.y, transform: `translate(${tip.flip ? 'calc(-100% - 12px)' : '12px'}, -50%)` }} role="status">
      {tip.title && <div className="tip-title">{tip.title}</div>}
      {tip.rows?.map((r, i) => (
        <div className="tip-row" key={i}>
          {r.color && <span className="key" style={{ background: r.color }} />}
          <span className="tip-label">{r.label}</span>
          <span className="tip-value">{r.value}</span>
        </div>
      ))}
    </div>
  )
}

// ---------------------------------------------------------------- marco común
export function Legend({ items }) {
  return (
    <ul className="legend">
      {items.map((s) => (
        <li key={s.id ?? s.label}>
          <span className={`key ${s.line ? 'key-line' : ''}`} style={{ background: s.color }} />
          {s.label}
        </li>
      ))}
    </ul>
  )
}

/**
 * Tarjeta de gráfico: título, subtítulo, leyenda y botón para ver los mismos datos en tabla.
 * table = { columns: [...], rows: [[...], ...] }
 */
export function ChartCard({ title, subtitle, legend, table, children, className = '', actions }) {
  const [showTable, setShowTable] = useState(false)
  return (
    <section className={`card chart-card ${className}`}>
      <header className="card-head">
        <div>
          <h3>{title}</h3>
          {subtitle && <p className="muted">{subtitle}</p>}
        </div>
        <div className="card-actions">
          {actions}
          {table && (
            <button type="button" className="btn-ghost small" onClick={() => setShowTable((v) => !v)} aria-pressed={showTable}>
              {showTable ? 'Ver gráfico' : 'Ver tabla'}
            </button>
          )}
        </div>
      </header>
      {legend && legend.length > 1 && !showTable && <Legend items={legend} />}
      {showTable && table ? <DataTable {...table} /> : children}
    </section>
  )
}

export function DataTable({ columns, rows }) {
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            {columns.map((c, i) => (
              <th key={i} className={i ? 'num' : ''}>{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((v, j) => (
                <td key={j} className={j ? 'num' : ''}>{v}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function Empty({ children = 'Todavía no hay datos.' }) {
  return <div className="empty">{children}</div>
}

// ---------------------------------------------------------------- líneas
/**
 * series: [{ id, label, color, values: number[] }] (todas del mismo largo que labels)
 * labels: string[] (eje X), area: relleno suave si hay una sola serie
 */
export function LineChart({ series, labels, height = 220, format = num, area = false, tickEvery }) {
  const [ref, width] = useWidth()
  const [hover, setHover] = useState(null)
  const pad = { l: 44, r: 16, t: 12, b: 26 }
  const n = labels.length
  const iw = Math.max(0, width - pad.l - pad.r)
  const ih = height - pad.t - pad.b
  const { max, ticks } = niceTicks(Math.max(0, ...series.flatMap((s) => s.values)))
  const x = (i) => pad.l + (n <= 1 ? iw / 2 : (i * iw) / (n - 1))
  const y = (v) => pad.t + ih - (v / max) * ih
  const every = tickEvery ?? Math.max(1, Math.ceil(n / Math.max(2, Math.floor(iw / 70))))

  const onMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const px = e.clientX - rect.left
    const i = Math.max(0, Math.min(n - 1, Math.round(((px - pad.l) / Math.max(1, iw)) * (n - 1))))
    setHover(i)
  }
  const tip =
    hover != null && width
      ? {
          x: x(hover),
          y: pad.t + ih / 2,
          flip: x(hover) > width * 0.6,
          title: labels[hover],
          rows: series.map((s) => ({ color: s.color, label: s.label, value: format(s.values[hover]) })),
        }
      : null

  return (
    <div className="chart" ref={ref} style={{ height }}>
      {width > 0 && (
        <svg width={width} height={height} onMouseMove={onMove} onMouseLeave={() => setHover(null)} role="img" aria-label={series.map((s) => s.label).join(', ')}>
          {ticks.map((t) => (
            <g key={t}>
              <line className={t === 0 ? 'axis' : 'grid'} x1={pad.l} x2={width - pad.r} y1={y(t)} y2={y(t)} />
              <text className="tick" x={pad.l - 8} y={y(t)} dy="0.32em" textAnchor="end">{format(t)}</text>
            </g>
          ))}
          {labels.map((l, i) =>
            showTick(i, n, every) ? (
              <text key={i} className="tick" x={x(i)} y={height - 6} textAnchor={i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}>
                {l}
              </text>
            ) : null
          )}
          {series.map((s) => {
            const d = s.values.map((v, i) => `${i ? 'L' : 'M'}${x(i)},${y(v)}`).join(' ')
            return (
              <g key={s.id}>
                {area && series.length === 1 && (
                  <path d={`${d} L${x(n - 1)},${y(0)} L${x(0)},${y(0)} Z`} fill={s.color} opacity="0.1" />
                )}
                <path d={d} fill="none" stroke={s.color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
                <circle cx={x(n - 1)} cy={y(s.values[n - 1] ?? 0)} r="4" fill={s.color} className="ring" />
              </g>
            )
          })}
          {hover != null && (
            <g>
              <line className="crosshair" x1={x(hover)} x2={x(hover)} y1={pad.t} y2={pad.t + ih} />
              {series.map((s) => (
                <circle key={s.id} cx={x(hover)} cy={y(s.values[hover])} r="4.5" fill={s.color} className="ring" />
              ))}
            </g>
          )}
        </svg>
      )}
      <Tooltip tip={tip} />
    </div>
  )
}

// ---------------------------------------------------------------- columnas (apiladas)
/**
 * data: [{ label, values: { [seriesId]: number } }]
 * series: [{ id, label, color }] en orden de apilado (de abajo hacia arriba)
 */
export function Columns({ data, series, height = 220, format = num, tickEvery, totalLabel = 'Total' }) {
  const [ref, width] = useWidth()
  const [hover, setHover] = useState(null)
  const pad = { l: 44, r: 8, t: 12, b: 26 }
  const n = data.length
  const iw = Math.max(0, width - pad.l - pad.r)
  const ih = height - pad.t - pad.b
  const totals = data.map((d) => series.reduce((s, se) => s + (d.values[se.id] || 0), 0))
  const { max, ticks } = niceTicks(Math.max(0, ...totals))
  const band = n ? iw / n : 0
  const bw = Math.max(1, Math.min(24, band - 2))
  const y = (v) => pad.t + ih - (v / max) * ih
  const every = tickEvery ?? Math.max(1, Math.ceil(n / Math.max(2, Math.floor(iw / 60))))
  const tip =
    hover != null
      ? {
          x: pad.l + band * hover + band / 2,
          y: Math.max(pad.t + 20, y(totals[hover])),
          flip: pad.l + band * hover > width * 0.6,
          title: data[hover].label,
          rows: [
            ...[...series].reverse().map((s) => ({ color: s.color, label: s.label, value: format(data[hover].values[s.id] || 0) })),
            ...(series.length > 1 ? [{ label: totalLabel, value: format(totals[hover]) }] : []),
          ],
        }
      : null

  return (
    <div className="chart" ref={ref} style={{ height }}>
      {width > 0 && (
        <svg width={width} height={height} onMouseLeave={() => setHover(null)} role="img">
          {ticks.map((t) => (
            <g key={t}>
              <line className={t === 0 ? 'axis' : 'grid'} x1={pad.l} x2={width - pad.r} y1={y(t)} y2={y(t)} />
              <text className="tick" x={pad.l - 8} y={y(t)} dy="0.32em" textAnchor="end">{format(t)}</text>
            </g>
          ))}
          {data.map((d, i) => {
            const cx = pad.l + band * i + (band - bw) / 2
            let acc = 0
            const visible = series.filter((s) => (d.values[s.id] || 0) > 0)
            return (
              <g key={i} opacity={hover == null || hover === i ? 1 : 0.55}>
                {visible.map((s, k) => {
                  const v = d.values[s.id]
                  const y0 = y(acc)
                  acc += v
                  const y1 = y(acc)
                  const last = k === visible.length - 1
                  // 2px de separación entre segmentos (excepto el de abajo)
                  const gap = k > 0 ? 2 : 0
                  const h = Math.max(0, y0 - y1 - gap)
                  return last ? (
                    <path key={s.id} d={topRounded(cx, y1, bw, h)} fill={s.color} />
                  ) : (
                    <rect key={s.id} x={cx} y={y1} width={bw} height={h} fill={s.color} />
                  )
                })}
                <rect x={pad.l + band * i} y={pad.t} width={band} height={ih} fill="transparent" onMouseEnter={() => setHover(i)} />
                {showTick(i, n, every) && (
                  <text className="tick" x={pad.l + band * i + band / 2} y={height - 6} textAnchor="middle">{d.label}</text>
                )}
              </g>
            )
          })}
        </svg>
      )}
      <Tooltip tip={tip} />
    </div>
  )
}

// ---------------------------------------------------------------- barras horizontales rankeadas
/** rows: [{ label, value, color?, note? }] — valor al final de la barra */
export function HBars({ rows, format = num, color = 'var(--series-1)', max: forcedMax, labelWidth = 120 }) {
  const [ref, width] = useWidth()
  const [hover, setHover] = useState(null)
  const rowH = 30
  const bh = 16
  const valueW = 64
  const max = forcedMax ?? Math.max(1, ...rows.map((r) => r.value))
  const iw = Math.max(0, width - labelWidth - valueW)
  const height = rows.length * rowH
  if (!rows.length) return <Empty />
  return (
    <div className="chart" ref={ref} style={{ height }}>
      {width > 0 && (
        <svg width={width} height={height} onMouseLeave={() => setHover(null)} role="img">
          <line className="axis" x1={labelWidth} x2={labelWidth} y1={0} y2={height} />
          {rows.map((r, i) => {
            const w = (r.value / max) * iw
            const yy = i * rowH + (rowH - bh) / 2
            return (
              <g key={r.label} onMouseEnter={() => setHover(i)} opacity={hover == null || hover === i ? 1 : 0.6}>
                <rect x={0} y={i * rowH} width={width} height={rowH} fill="transparent" />
                <text className="row-label" x={labelWidth - 10} y={yy + bh / 2} dy="0.32em" textAnchor="end">
                  {r.label.length > Math.floor(labelWidth / 7) ? `${r.label.slice(0, Math.floor(labelWidth / 7) - 1)}…` : r.label}
                </text>
                <path d={rightRounded(labelWidth, yy, Math.max(w, r.value > 0 ? 2 : 0), bh)} fill={r.color ?? color} />
                <text className="value-label" x={labelWidth + w + 6} y={yy + bh / 2} dy="0.32em">{format(r.value)}</text>
              </g>
            )
          })}
        </svg>
      )}
      {hover != null && rows[hover].note && (
        <Tooltip tip={{ x: labelWidth + 8, y: hover * rowH + rowH / 2, title: rows[hover].label, rows: rows[hover].note }} />
      )}
    </div>
  )
}

// ---------------------------------------------------------------- heatmap secuencial
const SEQ = 6
/** Paso de la escala secuencial (0 = vacío, 1..6 = de menos a más). */
export const seqStep = (v, max) => (v > 0 && max > 0 ? Math.min(SEQ, 1 + Math.floor((v / max) * (SEQ - 0.001))) : 0)

export function SeqLegend({ low = 'Menos', high = 'Más' }) {
  return (
    <div className="seq-legend" aria-hidden="true">
      <span>{low}</span>
      {Array.from({ length: SEQ + 1 }, (_, i) => (
        <span key={i} className="seq-cell" style={{ background: `var(--seq-${i})` }} />
      ))}
      <span>{high}</span>
    </div>
  )
}

/** Día de la semana × hora. cells: [{ dow: 1..7, hour: 0..23, n }] */
export function WeekHourHeatmap({ cells, format = (n) => `${num(n)} partidas` }) {
  const [hover, setHover] = useState(null)
  const grid = useMemo(() => {
    const g = Array.from({ length: 7 }, () => Array(24).fill(0))
    for (const c of cells) g[c.dow - 1][c.hour] += c.n
    return g
  }, [cells])
  const max = Math.max(0, ...grid.flat())
  const days = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']
  if (!max) return <Empty />
  return (
    <div className="whm">
      <div className="whm-grid" onMouseLeave={() => setHover(null)}>
        <span />
        {Array.from({ length: 24 }, (_, h) => (
          <span key={h} className="whm-hour">{h % 3 === 0 ? h : ''}</span>
        ))}
        {grid.map((row, d) => (
          <FragmentRow key={d} label={days[d]}>
            {row.map((v, h) => (
              <span
                key={h}
                className={`whm-cell ${hover && hover.d === d && hover.h === h ? 'on' : ''}`}
                style={{ background: `var(--seq-${seqStep(v, max)})` }}
                onMouseEnter={() => setHover({ d, h, v })}
                aria-label={`${days[d]} ${h} h: ${format(v)}`}
              />
            ))}
          </FragmentRow>
        ))}
      </div>
      <div className="whm-foot">
        <span className="muted small">
          {hover ? `${days[hover.d]} de ${hover.h} a ${hover.h + 1} h · ${format(hover.v)}` : 'Pasá el mouse por una celda'}
        </span>
        <SeqLegend />
      </div>
    </div>
  )
}
function FragmentRow({ label, children }) {
  return (
    <>
      <span className="whm-day">{label}</span>
      {children}
    </>
  )
}

/** Calendario de actividad (estilo "contribuciones"): una columna por semana. */
export function CalendarHeatmap({ days, end, weeks = 26, format = (v) => `${num(v)} min` }) {
  const [hover, setHover] = useState(null)
  const scrollRef = useRef(null)
  // en pantallas angostas, mostrar primero las semanas más recientes
  useLayoutEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollLeft = scrollRef.current.scrollWidth
  }, [weeks])
  // `end` es hoy (YYYY-MM-DD). Arranca el lunes de hace `weeks` semanas.
  const endD = new Date(`${end}T00:00:00Z`)
  const dow = (endD.getUTCDay() + 6) % 7 // 0 = lunes
  const start = new Date(endD)
  start.setUTCDate(start.getUTCDate() - dow - 7 * (weeks - 1))
  const cols = []
  const months = []
  for (let w = 0; w < weeks; w++) {
    const col = []
    for (let d = 0; d < 7; d++) {
      const dt = new Date(start)
      dt.setUTCDate(start.getUTCDate() + w * 7 + d)
      const iso = dt.toISOString().slice(0, 10)
      col.push({ iso, v: dt > endD ? null : days[iso] ?? 0 })
      if (d === 0 && dt.getUTCDate() <= 7)
        months.push({ w, label: dt.toLocaleDateString('es-AR', { month: 'short', timeZone: 'UTC' }).replace('.', '') })
    }
    cols.push(col)
  }
  const max = Math.max(0, ...Object.values(days))
  return (
    <div className="cal">
      <div className="cal-scroll" ref={scrollRef}>
        <div className="cal-months" style={{ gridTemplateColumns: `repeat(${weeks}, var(--cal-cell))` }}>
          {months.map((m) => (
            <span key={m.w} style={{ gridColumn: m.w + 1 }}>{m.label}</span>
          ))}
        </div>
        <div className="cal-grid" style={{ gridTemplateColumns: `repeat(${weeks}, var(--cal-cell))` }} onMouseLeave={() => setHover(null)}>
          {cols.map((col, w) =>
            col.map((c, d) => (
              <span
                key={c.iso}
                className="cal-cell"
                style={{ gridColumn: w + 1, gridRow: d + 1, background: c.v == null ? 'transparent' : `var(--seq-${seqStep(c.v, max)})` }}
                onMouseEnter={() => c.v != null && setHover(c)}
              />
            ))
          )}
        </div>
      </div>
      <div className="whm-foot">
        <span className="muted small">
          {hover
            ? `${new Date(`${hover.iso}T12:00:00Z`).toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })} · ${hover.v ? format(hover.v) : 'sin jugar'}`
            : 'Cada cuadrado es un día'}
        </span>
        <SeqLegend />
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- figuras
/** Barra segmentada alta: un total partido en partes, con % adentro si entra. */
export function SegBar({ parts, format = num, showLegend = true }) {
  const [hover, setHover] = useState(null)
  const total = parts.reduce((s, p) => s + p.value, 0)
  if (!total) return <Empty />
  return (
    <div className="segbar-wrap">
      <div className="segbar" role="img" aria-label={parts.map((p) => `${p.label}: ${format(p.value)}`).join(', ')} onMouseLeave={() => setHover(null)}>
        {parts
          .filter((p) => p.value > 0)
          .map((p) => {
            const share = (100 * p.value) / total
            return (
              <div
                key={p.label}
                className={`seg ${p.darkText ? 'dark-text' : ''}`}
                style={{ flexGrow: p.value, background: p.color }}
                onMouseEnter={() => setHover(p)}
                tabIndex={0}
                onFocus={() => setHover(p)}
              >
                {share >= 12 && <span>{Math.round(share)}%</span>}
              </div>
            )
          })}
      </div>
      <div className="segbar-foot">
        {showLegend && <Legend items={parts.map((p) => ({ label: p.label, color: p.color }))} />}
        <span className="muted small">{hover ? `${hover.label}: ${format(hover.value)} (${Math.round((100 * hover.value) / total)}%)` : ''}</span>
      </div>
    </div>
  )
}

/** Medidor de progreso: relleno sobre un riel del mismo tono, más claro. */
export function Meter({ value, color = 'var(--series-1)', label }) {
  const v = Math.max(0, Math.min(1, value || 0))
  return (
    <div className="meter" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(v * 100)} aria-label={label}>
      <div className="meter-track" style={{ background: color }} />
      <div className="meter-fill" style={{ width: `${v * 100}%`, background: color }} />
    </div>
  )
}

/** Tile de estadística: etiqueta, valor y (opcional) variación contra el período anterior. */
export function StatTile({ label, value, delta, deltaLabel = 'vs. período anterior', hint, upIsGood = true, accent }) {
  let d = null
  if (delta != null && Number.isFinite(delta)) {
    const up = delta > 0
    const good = delta === 0 ? null : up === upIsGood
    d = (
      <span className={`delta ${good == null ? '' : good ? 'good' : 'bad'}`}>
        <span aria-hidden="true">{delta === 0 ? '→' : up ? '▲' : '▼'}</span> {delta > 0 ? '+' : ''}
        {Math.round(delta)}% <span className="muted">{deltaLabel}</span>
      </span>
    )
  }
  return (
    <div className="tile">
      <div className="tile-label">
        {accent && <span className="key" style={{ background: accent }} />}
        {label}
      </div>
      <div className="tile-value">{value}</div>
      {d}
      {hint && <div className="muted small">{hint}</div>}
    </div>
  )
}

/** Variación porcentual (null si no hay base para comparar). */
export const change = (now, prev) => (prev > 0 ? ((now - prev) / prev) * 100 : null)

export function useNow(ms = 60000) {
  const [t, setT] = useState(Date.now())
  useEffect(() => {
    const id = setInterval(() => setT(Date.now()), ms)
    return () => clearInterval(id)
  }, [ms])
  return t
}
