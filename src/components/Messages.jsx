// Administración → Mensajes: lo que llega por los formularios de contacto
// (el de Minia y el del Truco) y los avisos push a todos los que activaron las notificaciones.
import { useCallback, useEffect, useMemo, useState } from 'react'
import * as api from '@api'
import { GAME_BY_ID, AppIcon } from '../games.jsx'
import { CatMark } from './Logo.jsx'
import { ago, dateLong } from '../format.js'

const SOURCES = {
  minia: 'Minia Web Designs',
  truco: 'El Trucazo',
  sudoku: 'Sudokazo',
  sudokazo: 'Sudokazo', // así lo guarda el formulario de Sudokazo
  chinchon: 'Chinchón',
}
const GAME_ALIAS = { sudokazo: 'sudoku' }

/** Ícono del sitio de donde vino el mensaje. */
export function SourceIcon({ source, size = 28 }) {
  const g = GAME_BY_ID[GAME_ALIAS[source] ?? source]
  if (g) return <AppIcon src={g.logo} name={g.name} size={size} />
  return (
    <span className="app-icon minia-icon" style={{ width: size, height: size }} aria-label="Minia Web Designs">
      <CatMark size={Math.round(size * 0.72)} title="" />
    </span>
  )
}

const STATUS = [
  ['nuevo', 'Nuevos'],
  ['resuelto', 'Resueltos'],
  ['todos', 'Todos'],
]

export default function Messages() {
  const [items, setItems] = useState(null)
  const [error, setError] = useState('')
  const [status, setStatus] = useState('nuevo')
  const [source, setSource] = useState('todos')
  const [busyId, setBusyId] = useState(null)

  const load = useCallback(() => {
    api
      .listContacts()
      .then((list) => {
        setItems(list)
        setError('')
      })
      .catch((e) => setError(e.message))
  }, [])
  useEffect(() => {
    load()
    return api.subscribeContacts(load)
  }, [load])

  const sources = useMemo(() => [...new Set((items ?? []).map((c) => c.source))], [items])
  const counts = useMemo(() => {
    const c = { nuevo: 0, resuelto: 0, todos: 0 }
    for (const m of items ?? []) if (source === 'todos' || m.source === source) {
      c[m.status]++
      c.todos++
    }
    return c
  }, [items, source])
  const shown = (items ?? []).filter((m) => (status === 'todos' || m.status === status) && (source === 'todos' || m.source === source))

  const act = async (m, fn) => {
    setBusyId(`${m.source}-${m.id}`)
    try {
      await fn()
      load()
    } catch (e) {
      setError(e.message)
    } finally {
      setBusyId(null)
    }
  }
  const toggle = (m) => act(m, () => api.setContactStatus(m.source, m.id, m.status === 'nuevo' ? 'resuelto' : 'nuevo'))
  const remove = (m) => {
    if (!window.confirm(`¿Borrar el mensaje de ${m.first_name} ${m.last_name}? No se puede deshacer.`)) return
    act(m, () => api.deleteContact(m.source, m.id))
  }
  const reply = (m) => {
    const subject = encodeURIComponent(`Re: tu mensaje a ${SOURCES[m.source] ?? 'Minia Web Designs'}`)
    const body = encodeURIComponent(`Hola ${m.first_name}:\n\n\n\n—\nTu mensaje:\n${m.message}`)
    return `mailto:${m.email}?subject=${subject}&body=${body}`
  }

  return (
    <div className="stack">
      <section className="card">
        <div className="card-head">
          <div>
            <h2>Mensajes de contacto</h2>
            <p className="muted">Los formularios de Minia y de El Trucazo, en un solo lugar.</p>
          </div>
        </div>
        <div className="msg-filters">
          <div className="filters" role="group" aria-label="Estado">
            {STATUS.map(([id, label]) => (
              <button key={id} className={`chip ${status === id ? 'on' : ''}`} aria-pressed={status === id} onClick={() => setStatus(id)}>
                {label} <span className="chip-count">{counts[id]}</span>
              </button>
            ))}
          </div>
          {sources.length > 1 && (
            <div className="filters" role="group" aria-label="Sitio">
              <button className={`chip ${source === 'todos' ? 'on' : ''}`} aria-pressed={source === 'todos'} onClick={() => setSource('todos')}>
                Todos los sitios
              </button>
              {sources.map((s) => (
                <button key={s} className={`chip chip-icon ${source === s ? 'on' : ''}`} aria-pressed={source === s} onClick={() => setSource(s)}>
                  <SourceIcon source={s} size={18} />
                  {SOURCES[s] ?? s}
                </button>
              ))}
            </div>
          )}
        </div>

        {error && <p className="error">{error}</p>}
        {!items ? (
          <p className="empty">Cargando mensajes…</p>
        ) : shown.length === 0 ? (
          <p className="empty">{status === 'nuevo' ? 'No hay mensajes sin resolver. 🎉' : 'No hay mensajes.'}</p>
        ) : (
          <ul className="msg-list">
            {shown.map((m) => {
              const key = `${m.source}-${m.id}`
              return (
                <li key={key} className={`msg ${m.status === 'resuelto' ? 'done' : ''}`}>
                  <SourceIcon source={m.source} size={40} />
                  <div className="msg-body">
                    <div className="msg-top">
                      <strong>{m.first_name} {m.last_name}</strong>
                      {m.username && <span className="muted small">@{m.username}</span>}
                      <span className="tag">{SOURCES[m.source] ?? m.source}</span>
                      {m.status === 'nuevo' && <span className="tag tag-new">Nuevo</span>}
                      <span className="muted small msg-date" title={dateLong(m.created_at)}>{ago(m.created_at)}</span>
                    </div>
                    <a className="link small" href={`mailto:${m.email}`}>{m.email}</a>
                    <p className="msg-text">{m.message}</p>
                    <div className="msg-actions">
                      <a className="btn small primary" href={reply(m)}>Responder por mail</a>
                      <button className="btn small" onClick={() => toggle(m)} disabled={busyId === key}>
                        {m.status === 'nuevo' ? 'Marcar como resuelto' : 'Volver a abrir'}
                      </button>
                      <button className="btn-ghost small" onClick={() => remove(m)} disabled={busyId === key}>Borrar</button>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <Broadcast />
    </div>
  )
}

/** Aviso push a todos los que activaron las notificaciones de Minia. */
function Broadcast() {
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')
  const [count, setCount] = useState(null)

  useEffect(() => {
    api.pushCount().then((r) => setCount(r.count)).catch(() => setCount(null))
  }, [])

  const send = async (onlyMe) => {
    if (!title.trim() || !body.trim()) return setNote('Escribí el título y el mensaje del aviso.')
    if (!onlyMe && !window.confirm(`¿Mandar "${title.trim()}" a ${count ?? 'todos los'} dispositivos?`)) return
    setBusy(true)
    setNote('')
    try {
      const r = await api.pushBroadcast(title, body, onlyMe)
      if (r.configured === false) setNote('Falta configurar la clave de notificaciones en Supabase (VAPID_PRIVATE_KEY).')
      else if (onlyMe) setNote(r.sent ? 'Te llegó la prueba. Revisá tus notificaciones.' : 'No llegó: activá las notificaciones en este dispositivo (campanita de arriba).')
      else {
        setNote(`Aviso mandado a ${r.sent} de ${r.total} dispositivos.`)
        setTitle('')
        setBody('')
      }
    } catch (e) {
      setNote(e.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="card">
      <div className="card-head">
        <div>
          <h2>Mandar un aviso</h2>
          <p className="muted">
            Llega como notificación a todos los que las activaron en Minia
            {count != null ? ` (${count} ${count === 1 ? 'dispositivo' : 'dispositivos'})` : ''}.
          </p>
        </div>
      </div>
      <div className="form">
        <label>
          Título
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={60} placeholder="¡Nuevo juego!" />
        </label>
        <label>
          Mensaje
          <textarea value={body} onChange={(e) => setBody(e.target.value)} maxLength={200} rows={3} placeholder="Ya podés jugar…" />
        </label>
        <div className="msg-actions">
          <button className="btn primary" onClick={() => send(false)} disabled={busy}>Mandar a todos</button>
          <button className="btn" onClick={() => send(true)} disabled={busy}>Probar conmigo</button>
          <span className="muted small">{body.length} / 200</span>
        </div>
        {note && <p className="small">{note}</p>}
      </div>
    </section>
  )
}
