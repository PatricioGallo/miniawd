// Backend real: el mismo Supabase (y las mismas cuentas) que los tres juegos.
import { createClient } from '@supabase/supabase-js'
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '../config.js'

export const MOCK = false
const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)

// Los juegos guardan las cuentas de usuario/contraseña con este mail interno.
const EMAIL_DOMAIN = 'jugadores.sudoku-pato.app'
const toEmail = (username) => `${username}@${EMAIL_DOMAIN}`
const normalizeUsername = (s) => String(s ?? '').trim().replace(/^@/, '').toLowerCase()
const looksLikeEmail = (s) => /\S+@\S+\.\S+/.test(s)

function explain(error) {
  const msg = error?.message || ''
  if (/invalid login credentials/i.test(msg)) return 'Usuario o contraseña incorrectos.'
  if (/already registered|already exists/i.test(msg)) return 'Ese usuario ya existe. Elegí otro.'
  if (/password should be at least/i.test(msg)) return 'La contraseña tiene que tener al menos 6 caracteres.'
  if (/administradores/i.test(msg)) return 'Esta sección es solo para administradores.'
  if (/fetch|network/i.test(msg)) return 'Sin conexión. Revisá internet y probá de nuevo.'
  return msg || 'Algo salió mal. Probá de nuevo.'
}
const check = ({ data, error }) => {
  if (error) throw new Error(explain(error))
  return data
}

export async function getSessionUser() {
  const { data } = await sb.auth.getSession()
  return data.session?.user ?? null
}

export function onAuthChange(cb) {
  const { data } = sb.auth.onAuthStateChange((_e, session) => cb(session?.user ?? null))
  return () => data.subscription.unsubscribe()
}

/** Entrar con usuario (o el mail de la cuenta) y contraseña, igual que en los juegos. */
export async function signIn(raw, password) {
  let username = normalizeUsername(raw)
  if (!username || !password) throw new Error('Completá usuario y contraseña.')
  if (looksLikeEmail(username)) {
    username = check(await sb.rpc('username_for_email', { p_email: username }))
    if (!username) throw new Error('Usuario o contraseña incorrectos.')
  }
  return check(await sb.auth.signInWithPassword({ email: toEmail(username), password })).user
}

export async function signUp({ username: raw, password, firstName = '', lastName = '' }) {
  const username = normalizeUsername(raw)
  if (!/^[a-z0-9_.]{3,20}$/.test(username))
    throw new Error('El usuario va de 3 a 20 caracteres: letras, números, punto o guion bajo.')
  if ((password ?? '').length < 6) throw new Error('La contraseña tiene que tener al menos 6 caracteres.')
  const taken = check(await sb.from('profiles').select('id').eq('username', username).maybeSingle())
  if (taken) throw new Error('Ese usuario ya existe. Elegí otro.')
  const data = check(
    await sb.auth.signUp({
      email: toEmail(username),
      password,
      options: { data: { username, first_name: firstName.trim(), last_name: lastName.trim() } },
    })
  )
  return data.user
}

/** Entrar (o crear la cuenta) con Google: vuelve a esta misma página. */
export async function signInWithGoogle() {
  const back = window.location.origin + window.location.pathname
  check(await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: back } }))
}

export async function signOut() {
  await sb.auth.signOut()
}

export const myStats = async () => check(await sb.rpc('hub_my_stats'))
export const adminStats = async (days) => check(await sb.rpc('hub_admin_stats', { p_days: days }))

// ---------- Contacto (se puede mandar sin cuenta; solo lo leen los administradores) ----------
export async function sendContact({ firstName, lastName, email, message }) {
  check(await sb.rpc('hub_send_contact', { p_first: firstName, p_last: lastName, p_email: email, p_message: message }))
}
/** Bandeja del administrador: mensajes de Minia y del Truco juntos (cada uno con su "source"). */
export const listContacts = async () => check(await sb.rpc('hub_contact_list'))
export async function setContactStatus(source, id, status) {
  check(await sb.rpc('hub_contact_set_status', { p_source: source, p_id: id, p_status: status }))
}
export async function deleteContact(source, id) {
  check(await sb.rpc('hub_contact_delete', { p_source: source, p_id: id }))
}
/** Avisa cuando llega o cambia un mensaje (solo les llega a los administradores). */
// Cada llamada abre su propio canal: la campanita y la pestaña Mensajes escuchan a la vez,
// y Supabase devuelve el mismo canal si el nombre se repite (y falla al sumarle cambios).
let channelSeq = 0
export function subscribeContacts(cb) {
  try {
    const ch = sb
      .channel(`hub-contact-${++channelSeq}-${Math.random().toString(36).slice(2, 8)}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'hub_contact' }, cb)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'truco_contact' }, cb)
      .subscribe()
    return () => sb.removeChannel(ch)
  } catch (e) {
    console.warn('Sin aviso en tiempo real de mensajes:', e)
    return () => {}
  }
}

// ---------- Notificaciones push (función "minia" de Supabase) ----------
async function server(op, body = {}) {
  const { data, error } = await sb.functions.invoke('minia', { body: { op, ...body } })
  if (error) {
    let msg = error.message
    try {
      msg = (await error.context.json()).error || msg
    } catch {
      /* sin detalle */
    }
    throw new Error(explain({ message: msg }))
  }
  return data
}
export const pushSubscribe = (subscription) => server('push_subscribe', { subscription })
export const pushUnsubscribe = (endpoint) => server('push_unsubscribe', { endpoint })
export const pushTest = () => server('push_test')
export const pushBroadcast = (title, body, onlyMe = false) => server('push_broadcast', { title, body, onlyMe })
export const pushCount = () => server('push_count')
