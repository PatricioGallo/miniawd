// Campanita de notificaciones (en el encabezado, con sesión iniciada).
// - Administradores: los mensajes de contacto sin resolver (de Minia y del Truco), en tiempo real,
//   con un aviso arriba cuando llega uno nuevo.
// - Todos: activar o apagar las notificaciones push en este dispositivo.
import { useCallback, useEffect, useRef, useState } from 'react'
import * as api from '@api'
import { go } from '../router.js'
import { ago } from '../format.js'
import { disablePush, enablePush, pushState } from '../push.js'
import { SourceIcon } from './Messages.jsx'

const short = (t = '', n = 80) => {
  const s = t.replace(/\s+/g, ' ').trim()
  return s.length > n ? `${s.slice(0, n - 1)}…` : s
}

const STATE_TEXT = {
  on: 'Activadas en este dispositivo.',
  off: 'Recibí avisos aunque no tengas la página abierta.',
  denied: 'El navegador las tiene bloqueadas. Habilitalas en los permisos del sitio.',
  install: 'En iPhone, primero instalá la página: Compartir → Agregar a inicio.',
  unsupported: 'Este navegador no permite notificaciones.',
}

function BellIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
    </svg>
  )
}

export default function Notifications({ isAdmin }) {
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState([])
  const [toast, setToast] = useState(null)
  const [push, setPush] = useState('off')
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')
  const known = useRef(null)
  const ref = useRef(null)

  // Mensajes sin resolver (solo administradores), con aviso cuando llega uno nuevo
  const load = useCallback(async () => {
    if (!isAdmin) return
    try {
      const list = (await api.listContacts()).filter((c) => c.status === 'nuevo')
      const keys = list.map((c) => `${c.source}-${c.id}`)
      if (known.current) {
        const fresh = list.find((c) => !known.current.has(`${c.source}-${c.id}`))
        if (fresh) setToast(fresh)
      }
      known.current = new Set(keys)
      setItems(list)
    } catch {
      /* sin conexión: se reintenta con el próximo cambio */
    }
  }, [isAdmin])

  useEffect(() => {
    if (!isAdmin) return
    load()
    const off = api.subscribeContacts(() => load())
    const timer = setInterval(load, 60000)
    return () => {
      off()
      clearInterval(timer)
    }
  }, [isAdmin, load])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 7000)
    return () => clearTimeout(t)
  }, [toast])

  useEffect(() => {
    pushState().then(setPush)
  }, [open])

  useEffect(() => {
    if (!open) return
    const close = (e) => !ref.current?.contains(e.target) && setOpen(false)
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [open])

  const toggle = async () => {
    setBusy(true)
    setNote('')
    try {
      setPush(push === 'on' ? await disablePush() : await enablePush())
    } catch (e) {
      setNote(e.message)
    } finally {
      setBusy(false)
    }
  }
  const test = async () => {
    setBusy(true)
    setNote('')
    try {
      const r = await api.pushTest()
      setNote(r.configured === false ? 'Falta configurar la clave de notificaciones en Supabase.' : 'Listo: te mandamos un aviso de prueba.')
    } catch (e) {
      setNote(e.message)
    } finally {
      setBusy(false)
    }
  }
  const openInbox = () => {
    setOpen(false)
    setToast(null)
    go('admin/mensajes')
  }

  const count = items.length
  return (
    <div className="notif" ref={ref}>
      <button
        className="notif-btn"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={count ? `Notificaciones: ${count} mensajes sin resolver` : 'Notificaciones'}
      >
        <BellIcon />
        {count > 0 && <span className="notif-badge">{count > 9 ? '9+' : count}</span>}
      </button>

      {open && (
        <div className="menu notif-menu" role="dialog" aria-label="Notificaciones">
          <div className="notif-head">
            <strong>Notificaciones</strong>
          </div>

          {isAdmin && (
            <div className="notif-section">
              <p className="notif-label">Mensajes sin resolver</p>
              {count === 0 ? (
                <p className="muted small notif-empty">No hay mensajes nuevos.</p>
              ) : (
                <ul className="notif-list">
                  {items.slice(0, 6).map((c) => (
                    <li key={`${c.source}-${c.id}`}>
                      <button onClick={openInbox}>
                        <SourceIcon source={c.source} size={30} />
                        <span>
                          <strong>{c.first_name} {c.last_name}</strong>
                          <span className="muted small">{short(c.message)}</span>
                          <span className="muted small">{ago(c.created_at)}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <button className="link chev small notif-all" onClick={openInbox}>Ver todos los mensajes</button>
            </div>
          )}

          <div className="notif-section">
            <p className="notif-label">En este dispositivo</p>
            <p className="muted small">{STATE_TEXT[push]}</p>
            {(push === 'on' || push === 'off') && (
              <div className="notif-actions">
                <button className={`btn small ${push === 'on' ? '' : 'primary'}`} onClick={toggle} disabled={busy}>
                  {push === 'on' ? 'Desactivar' : 'Activar notificaciones'}
                </button>
                {push === 'on' && (
                  <button className="link small" onClick={test} disabled={busy}>Probar</button>
                )}
              </div>
            )}
            {note && <p className="small notif-note">{note}</p>}
          </div>
        </div>
      )}

      {toast && !open && (
        <button className="card notif-toast" onClick={openInbox} role="status">
          <SourceIcon source={toast.source} size={36} />
          <span>
            <strong>Mensaje de {toast.first_name} {toast.last_name}</strong>
            <span className="muted small">{short(toast.message, 90)}</span>
          </span>
        </button>
      )}
    </div>
  )
}
