// Configuración (#/configuracion): todo lo que se puede cambiar de la cuenta.
// Es la misma cuenta de los juegos y se guarda en las mismas tablas que usan El Trucazo y Sudokazo,
// así que lo que cambies acá se ve también en los juegos (y al revés).
import { useEffect, useRef, useState } from 'react'
import * as api from '@api'
import { go, readSub } from '../router.js'
import { GAME_BY_ID, AppIcon } from '../games.jsx'
import Avatar from './Avatar.jsx'
import { COUNTRIES, flagOf } from '../countries.js'
import { NETWORKS, BIO_MAX, cleanLink } from '../profileLinks.js'
import { disablePush, enablePush, pushState } from '../push.js'
import { useInstall } from '../install.js'

const TABS = [
  ['cuenta', 'Cuenta'],
  ['juegos', 'Perfil en los juegos'],
  ['avisos', 'Notificaciones'],
  ['app', 'App'],
  ['ayuda', 'Ayuda'],
]

/** Interruptor con título y explicación. */
function Switch({ label, hint, checked, disabled, onChange }) {
  return (
    <label className={`switch-row ${disabled ? 'is-disabled' : ''}`}>
      <span className="switch-text">
        <b>{label}</b>
        {hint && <span className="muted small">{hint}</span>}
      </span>
      <input type="checkbox" role="switch" checked={Boolean(checked)} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span className="switch" aria-hidden="true" />
    </label>
  )
}

/** Guardar con "Guardando…" y un mensaje de resultado. */
function useSaving() {
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null) // { ok, text }
  const run = async (fn, okText) => {
    setBusy(true)
    setMsg(null)
    try {
      await fn()
      if (okText) setMsg({ ok: true, text: okText })
    } catch (e) {
      setMsg({ ok: false, text: e.message })
    } finally {
      setBusy(false)
    }
  }
  return { busy, msg, run, setMsg }
}
const Msg = ({ msg }) => (msg ? <p className={msg.ok ? 'settings-ok small' : 'error'} role="status">{msg.text}</p> : null)

function Block({ title, hint, children, icon }) {
  return (
    <section className="card settings-block">
      <div className="settings-head">
        {icon}
        <div>
          <h3>{title}</h3>
          {hint && <p className="muted small">{hint}</p>}
        </div>
      </div>
      {children}
    </section>
  )
}

// ---------- Cuenta ----------
function PhotoAndName({ profile, onProfile }) {
  const [form, setForm] = useState({ first_name: profile.first_name ?? '', last_name: profile.last_name ?? '' })
  const { busy, msg, run } = useSaving()
  const file = useRef(null)
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const changed = form.first_name.trim() !== (profile.first_name ?? '') || form.last_name.trim() !== (profile.last_name ?? '')
  const name = [profile.first_name, profile.last_name].filter(Boolean).join(' ') || profile.username

  return (
    <Block title="Tus datos" hint="Tu nombre y tu foto se ven en los juegos: en las mesas, el ranking y tu perfil.">
      <div className="settings-photo">
        <Avatar url={profile.avatar_url} name={name} size={72} />
        <div className="settings-actions">
          <button className="btn small" disabled={busy} onClick={() => file.current?.click()}>
            {profile.avatar_url ? 'Cambiar foto' : 'Subir foto'}
          </button>
          {profile.avatar_url && (
            <button className="btn-ghost small" disabled={busy} onClick={() => run(async () => onProfile(await api.removeAvatar()), 'Sacamos tu foto.')}>
              Sacar foto
            </button>
          )}
          <input
            ref={file}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0]
              e.target.value = ''
              if (f) run(async () => onProfile(await api.uploadAvatar(f)), 'Foto actualizada.')
            }}
          />
        </div>
      </div>
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault()
          run(async () => onProfile(await api.updateProfile(form)), 'Datos guardados.')
        }}
      >
        <div className="row2">
          <label>
            Nombre
            <input value={form.first_name} onChange={set('first_name')} maxLength={40} autoComplete="given-name" />
          </label>
          <label>
            Apellido
            <input value={form.last_name} onChange={set('last_name')} maxLength={40} autoComplete="family-name" />
          </label>
        </div>
        <p className="muted small">Usuario: <b>@{profile.username}</b> (no se puede cambiar).</p>
        {changed && (
          <div>
            <button className="btn primary" disabled={busy}>{busy ? 'Guardando…' : 'Guardar'}</button>
          </div>
        )}
      </form>
      <Msg msg={msg} />
    </Block>
  )
}

function MyEmail({ email: initial }) {
  const [saved, setSaved] = useState(initial)
  const [editing, setEditing] = useState(false)
  const [email, setEmail] = useState('')
  const [sentTo, setSentTo] = useState('')
  const [code, setCode] = useState('')
  const { busy, msg, run, setMsg } = useSaving()
  const send = (to) =>
    run(async () => {
      setSentTo(await api.sendEmailCode(to))
      setCode('')
    })
  const cancel = () => (setSentTo(''), setEditing(false), setEmail(''), setMsg(null))

  return (
    <Block title="Tu mail" hint="Sirve para recuperar la cuenta si te olvidás la contraseña y para entrar escribiéndolo en vez del usuario. Nadie más lo ve.">
      {sentTo ? (
        <form
          className="form"
          onSubmit={(e) => {
            e.preventDefault()
            run(async () => {
              setSaved(await api.confirmEmail(sentTo, code))
              setSentTo('')
              setEditing(false)
              setEmail('')
            }, 'Listo: tu mail quedó confirmado.')
          }}
        >
          <p className="small">
            Te mandamos un código a <b>{sentTo}</b>. Si no aparece, mirá en spam o "correo no deseado".
          </p>
          <label>
            Código
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="123456"
              className="code-input"
            />
          </label>
          <div className="settings-actions">
            <button className="btn primary" disabled={busy || code.length < 6}>{busy ? 'Confirmando…' : 'Confirmar mail'}</button>
            <button type="button" className="btn-ghost small" onClick={() => send(sentTo)} disabled={busy}>Mandar otro código</button>
            <button type="button" className="btn-ghost small" onClick={cancel}>Cancelar</button>
          </div>
        </form>
      ) : saved.email && !editing ? (
        <div className="settings-actions">
          <span className="email-current">{saved.email}</span>
          <span className={`tag ${saved.verified ? 'tag-ok' : ''}`}>{saved.verified ? '✓ Confirmado' : 'Sin confirmar'}</span>
          {!saved.verified && (
            <button className="btn small primary" onClick={() => send(saved.email)} disabled={busy}>{busy ? 'Mandando…' : 'Confirmarlo con un código'}</button>
          )}
          <button className="btn-ghost small" onClick={() => (setEditing(true), setEmail(''), setMsg(null))}>Cambiar el mail</button>
        </div>
      ) : (
        <form
          className="form"
          onSubmit={(e) => {
            e.preventDefault()
            send(email)
          }}
        >
          <label>
            {saved.email ? 'Mail nuevo' : 'Tu mail'}
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" autoCapitalize="none" spellCheck="false" placeholder="tu@mail.com" required />
          </label>
          <div className="settings-actions">
            <button className="btn primary" disabled={busy || !email.trim()}>{busy ? 'Mandando…' : 'Mandarme el código'}</button>
            {editing && <button type="button" className="btn-ghost small" onClick={cancel}>Cancelar</button>}
          </div>
        </form>
      )}
      <Msg msg={msg} />
    </Block>
  )
}

function GoogleLink({ auth }) {
  const { busy, msg, run } = useSaving()
  return (
    <Block title="Google">
      {auth.google ? (
        <p className="small">
          {auth.password ? 'Tu cuenta está vinculada con Google' : 'Entrás con Google'}
          {auth.googleEmail ? <>: <b>{auth.googleEmail}</b></> : ''}.
        </p>
      ) : (
        <>
          <p className="muted small">Vinculá tu cuenta de Google para entrar con un toque, sin escribir usuario ni contraseña. Tus estadísticas y tu nivel siguen siendo los mismos.</p>
          <div>
            <button className="btn" disabled={busy} onClick={() => run(api.linkGoogle)}>Vincular con Google</button>
          </div>
        </>
      )}
      <Msg msg={msg} />
    </Block>
  )
}

function Password() {
  const [form, setForm] = useState({ current: '', next: '', repeat: '' })
  const { busy, msg, run, setMsg } = useSaving()
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))
  return (
    <Block title="Contraseña">
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault()
          if (form.next !== form.repeat) return setMsg({ ok: false, text: 'Las dos contraseñas nuevas no coinciden.' })
          run(async () => {
            await api.changePassword(form.current, form.next)
            setForm({ current: '', next: '', repeat: '' })
          }, 'Listo, cambiaste tu contraseña. La próxima vez entrá con la nueva.')
        }}
      >
        <label>
          Contraseña actual
          <input type="password" value={form.current} onChange={set('current')} autoComplete="current-password" />
        </label>
        <div className="row2">
          <label>
            Nueva
            <input type="password" value={form.next} onChange={set('next')} autoComplete="new-password" minLength={6} />
          </label>
          <label>
            Repetila
            <input type="password" value={form.repeat} onChange={set('repeat')} autoComplete="new-password" minLength={6} />
          </label>
        </div>
        <div>
          <button className="btn" disabled={busy || !form.current || form.next.length < 6 || !form.repeat}>{busy ? 'Cambiando…' : 'Cambiar contraseña'}</button>
        </div>
      </form>
      <Msg msg={msg} />
    </Block>
  )
}

// ---------- Perfil en los juegos ----------
/** Biografía y redes del perfil de un juego (las ve cualquier jugador). */
function GameBio({ profile, prefix, onProfile, placeholder }) {
  const bioKey = `${prefix}_bio`
  const linksKey = `${prefix}_links`
  const fromProfile = (p) => ({ bio: p[bioKey] ?? '', ...Object.fromEntries(NETWORKS.map((n) => [n.id, p[linksKey]?.[n.id] ?? ''])) })
  const [form, setForm] = useState(() => fromProfile(profile))
  const { busy, msg, run, setMsg } = useSaving()
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const changed = JSON.stringify(form) !== JSON.stringify(fromProfile(profile))
  const submit = (e) => {
    e.preventDefault()
    const links = {}
    for (const n of NETWORKS) {
      const r = cleanLink(n, form[n.id])
      if (r.error) return setMsg({ ok: false, text: r.error })
      if (r.value) links[n.id] = r.value
    }
    run(async () => {
      const p = await api.updateProfile({ [bioKey]: form.bio.slice(0, BIO_MAX), [linksKey]: links })
      onProfile(p)
      setForm(fromProfile(p))
    }, 'Perfil guardado.')
  }
  return (
    <form className="form" onSubmit={submit}>
      <label>
        <span>Sobre vos <span className="muted">({form.bio.length}/{BIO_MAX})</span></span>
        <textarea className="short" value={form.bio} onChange={set('bio')} maxLength={BIO_MAX} rows={3} placeholder={placeholder} />
      </label>
      <div className="row2">
        {NETWORKS.map((n) => (
          <label key={n.id}>
            {n.label}
            <input value={form[n.id]} onChange={set(n.id)} placeholder={n.placeholder} autoCapitalize="none" autoCorrect="off" spellCheck="false" inputMode={n.id === 'web' ? 'url' : 'text'} maxLength={200} />
          </label>
        ))}
      </div>
      {changed && (
        <div>
          <button className="btn primary" disabled={busy}>{busy ? 'Guardando…' : 'Guardar'}</button>
        </div>
      )}
      <Msg msg={msg} />
    </form>
  )
}

const GameIcon = ({ id }) => <AppIcon src={GAME_BY_ID[id].logo} name={GAME_BY_ID[id].name} size={40} />

function TrucoProfile({ profile, truco, onProfile, onTruco }) {
  const { busy, msg, run } = useSaving()
  const save = (patch, ok) => run(async () => onTruco(await api.saveTrucoSettings(patch)), ok)
  return (
    <Block title="El Trucazo" icon={<GameIcon id="truco" />} hint="Lo que pongas acá aparece en tu perfil del Truco.">
      <form className="form">
        <label>
          Nacionalidad
          <select value={truco.country ?? ''} disabled={busy} onChange={(e) => save({ country: e.target.value || null }, 'Nacionalidad guardada.')}>
            <option value="">Sin elegir</option>
            {COUNTRIES.map(([code, name]) => (
              <option key={code} value={code}>{flagOf(code)} {name}</option>
            ))}
          </select>
        </label>
      </form>
      <Switch
        label="Perfil privado"
        hint="Tus estadísticas y tu nacionalidad solo las ven tus amigos. Tu nombre, foto y nivel se siguen viendo."
        checked={truco.private_profile}
        disabled={busy}
        onChange={(v) => save({ private_profile: v })}
      />
      <Msg msg={msg} />
      <GameBio profile={profile} prefix="truco" onProfile={onProfile} placeholder="Ej.: Juego desde los 10 años. Siempre con flor." />
    </Block>
  )
}

function SudokuProfile({ profile, onProfile }) {
  const { busy, msg, run } = useSaving()
  return (
    <Block title="Sudokazo" icon={<GameIcon id="sudoku" />} hint="Lo que pongas acá aparece en tu perfil del Sudokazo.">
      <Switch
        label="Perfil privado"
        hint="Tus estadísticas por nivel solo las ves vos."
        checked={profile.sudoku_private}
        disabled={busy}
        onChange={(v) => run(async () => onProfile(await api.updateProfile({ sudoku_private: v })))}
      />
      <Msg msg={msg} />
      <GameBio profile={profile} prefix="sudoku" onProfile={onProfile} placeholder="Ej.: Fan de los difíciles. Sin pistas." />
    </Block>
  )
}

// ---------- Notificaciones ----------
const PUSH_TEXT = {
  denied: 'El navegador las tiene bloqueadas para esta página. Habilitalas en los permisos del sitio y volvé acá.',
  install: 'En iPhone, las notificaciones solo funcionan con la página instalada: Compartir → Agregar a inicio.',
  unsupported: 'Este navegador no permite notificaciones.',
}

function MiniaPush() {
  const [state, setState] = useState(null)
  const { busy, msg, run } = useSaving()
  const refresh = () => pushState().then(setState).catch(() => setState('unsupported'))
  useEffect(() => {
    refresh()
  }, [])
  return (
    <Block title="Minia Web Designs" hint="Avisos de esta página: novedades y, si sos administrador, los mensajes de contacto nuevos.">
      {state === null ? (
        <p className="muted small">Revisando…</p>
      ) : state === 'on' || state === 'off' ? (
        <Switch
          label="Avisos en este dispositivo"
          hint="Te llegan aunque tengas la página cerrada."
          checked={state === 'on'}
          disabled={busy}
          onChange={(on) =>
            run(async () => {
              setState(on ? await enablePush() : await disablePush())
            }, on ? 'Notificaciones activadas.' : 'Notificaciones desactivadas.')
          }
        />
      ) : (
        <p className="muted small">{PUSH_TEXT[state]}</p>
      )}
      {state === 'on' && (
        <div>
          <button
            className="btn-ghost small"
            disabled={busy}
            onClick={() =>
              run(async () => {
                const r = await api.pushTest()
                if (r?.configured === false) throw new Error('El servidor todavía no tiene configurado el envío de avisos.')
              }, 'Te mandamos una notificación de prueba.')
            }
          >
            Probar una notificación
          </button>
        </div>
      )}
      <Msg msg={msg} />
    </Block>
  )
}

function TrucoNotices({ truco, onTruco, isAdmin }) {
  const { busy, msg, run } = useSaving()
  const toggle = (k) => (v) => run(async () => onTruco(await api.saveTrucoSettings({ [k]: v })))
  return (
    <Block title="El Trucazo" icon={<GameIcon id="truco" />} hint="Qué avisos te manda la app del Truco (se activan en cada celular desde el Truco).">
      <Switch label="Invitaciones a jugar" hint="Cuando te invitan a una mesa, te eligen de compañero o arranca una partida tuya." checked={truco.notify_invites} disabled={busy} onChange={toggle('notify_invites')} />
      <Switch label="Pedidos de amistad" checked={truco.notify_friends} disabled={busy} onChange={toggle('notify_friends')} />
      <Switch label="Te toca jugar" hint="Si en una partida online te toca y tenés la app cerrada o en segundo plano." checked={truco.notify_turn !== false} disabled={busy} onChange={toggle('notify_turn')} />
      <Switch label="Novedades del Trucazo" hint="Avisos generales: torneos y cosas nuevas en la app." checked={truco.notify_news !== false} disabled={busy} onChange={toggle('notify_news')} />
      {isAdmin && (
        <Switch label="Nuevos registros" hint="Solo para administradores: cuando alguien se crea una cuenta." checked={truco.notify_signups !== false} disabled={busy} onChange={toggle('notify_signups')} />
      )}
      <Msg msg={msg} />
    </Block>
  )
}

// ---------- App ----------
function InstallBlock() {
  const { available, install, hint, closeHint, standalone, ios } = useInstall()
  return (
    <Block title="Instalar la app" hint="Instalada se abre a pantalla completa con su ícono, como cualquier app, y te pueden llegar las notificaciones.">
      {standalone ? (
        <p className="settings-ok small">✓ Ya la estás usando instalada.</p>
      ) : available ? (
        <div>
          <button className="btn primary" onClick={install}>Instalar app</button>
        </div>
      ) : (
        <p className="muted small">
          {ios
            ? 'En Safari tocá Compartir (el cuadrado con la flecha) y después "Agregar a inicio".'
            : 'Buscá "Instalar" o "Agregar a la pantalla de inicio" en el menú de tu navegador. En Chrome y Edge aparece también un ícono en la barra de direcciones.'}
        </p>
      )}
      {hint && (
        <p className="small">
          En Safari tocá <b>Compartir</b> (el cuadrado con la flecha) y después <b>Agregar a inicio</b>.{' '}
          <button className="link" onClick={closeHint}>Entendido</button>
        </p>
      )}
    </Block>
  )
}

export default function Settings({ isAdmin, onChanged }) {
  const [tab, setTabState] = useState(() => (TABS.some(([id]) => id === readSub()) ? readSub() : 'cuenta'))
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const setTab = (id) => {
    setTabState(id)
    window.history.replaceState(null, '', `${window.location.pathname}#/configuracion/${id}`)
  }
  useEffect(() => {
    api.getAccount().then(setData).catch((e) => setError(e.message))
  }, [])
  const onProfile = (p) => {
    setData((d) => ({ ...d, profile: { ...d.profile, ...p } }))
    onChanged?.()
  }
  const onTruco = (t) => setData((d) => ({ ...d, truco: { ...d.truco, ...t } }))

  return (
    <div className="page settings">
      <div>
        <h1 className="page-title">Configuración</h1>
        <p className="muted">Tu cuenta es la misma en Minia y en todos los juegos: lo que cambies acá se ve también allá.</p>
      </div>
      <div className="tabs" role="tablist" aria-label="Secciones de la configuración">
        {TABS.map(([id, label]) => (
          <button key={id} role="tab" aria-selected={tab === id} className={`tab ${tab === id ? 'on' : ''}`} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </div>
      {error && <p className="error">{error}</p>}
      {!data ? (
        !error && <p className="muted">Cargando…</p>
      ) : (
        <div className="settings-panel" role="tabpanel" key={tab}>
          {tab === 'cuenta' && (
            <>
              <PhotoAndName profile={data.profile} onProfile={onProfile} />
              <MyEmail email={data.email} />
              <GoogleLink auth={data.auth} />
              {data.auth.password && <Password />}
              <Block title="Sesión">
                <div>
                  <button className="btn" onClick={async () => { await api.signOut(); go('') }}>Cerrar sesión</button>
                </div>
              </Block>
            </>
          )}
          {tab === 'juegos' && (
            <>
              <TrucoProfile profile={data.profile} truco={data.truco} onProfile={onProfile} onTruco={onTruco} />
              <SudokuProfile profile={data.profile} onProfile={onProfile} />
            </>
          )}
          {tab === 'avisos' && (
            <>
              <MiniaPush />
              <TrucoNotices truco={data.truco} onTruco={onTruco} isAdmin={isAdmin} />
            </>
          )}
          {tab === 'app' && <InstallBlock />}
          {tab === 'ayuda' && (
            <Block title="¿Necesitás ayuda?" hint="Si algo no anda o querés borrar tu cuenta, escribinos y te respondemos por mail.">
              <div className="settings-actions">
                <button className="btn primary" onClick={() => go('contacto')}>Escribirnos</button>
                <a className="btn-ghost small" href="#/terminos">Términos y condiciones</a>
                <a className="btn-ghost small" href="#/privacidad">Privacidad</a>
              </div>
            </Block>
          )}
        </div>
      )}
    </div>
  )
}
