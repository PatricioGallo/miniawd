// Backend real: el mismo Supabase (y las mismas cuentas) que los tres juegos.
import { createClient, FunctionRegion } from '@supabase/supabase-js'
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

// ---------- Configuración de la cuenta ----------
// Es la misma cuenta de los juegos: se guarda en las mismas tablas que usan El Trucazo y Sudokazo,
// así que lo que cambies acá se ve también allá.
export const TRUCO_DEFAULTS = { country: null, private_profile: false, notify_invites: true, notify_friends: true, notify_turn: true, notify_news: true, notify_signups: true }

async function me() {
  const { data } = await sb.auth.getUser()
  if (!data.user) throw new Error('Iniciá sesión.')
  return data.user
}

/** Todo lo que muestra la configuración: perfil, mail, cómo entra y la configuración del Truco. */
export async function getAccount() {
  const user = await me()
  const [profile, email, truco] = await Promise.all([
    sb.from('profiles').select('*').eq('id', user.id).single().then(check),
    sb.from('account_emails').select('email, verified').eq('user_id', user.id).maybeSingle().then(check),
    sb.from('truco_settings').select('*').eq('user_id', user.id).maybeSingle().then(check),
  ])
  const ids = user.identities ?? []
  const google = ids.find((i) => i.provider === 'google')
  return {
    profile,
    email: { email: email?.email ?? '', verified: Boolean(email?.verified) },
    truco: { ...TRUCO_DEFAULTS, ...truco },
    auth: { password: ids.some((i) => i.provider === 'email'), google: Boolean(google), googleEmail: google?.identity_data?.email ?? null },
  }
}

const PROFILE_FIELDS = ['first_name', 'last_name', 'truco_bio', 'truco_links', 'sudoku_bio', 'sudoku_links', 'sudoku_private']
/** Cambia campos de mi perfil (nombre, biografías y redes de cada juego, perfil privado del Sudokazo). */
export async function updateProfile(patch) {
  const user = await me()
  const clean = Object.fromEntries(Object.entries(patch).filter(([k]) => PROFILE_FIELDS.includes(k)))
  for (const k of ['first_name', 'last_name', 'truco_bio', 'sudoku_bio']) if (k in clean) clean[k] = String(clean[k] ?? '').trim() || null
  if ((clean.first_name ?? '').length > 40 || (clean.last_name ?? '').length > 40) throw new Error('Nombre y apellido: hasta 40 caracteres cada uno.')
  return check(await sb.from('profiles').update(clean).eq('id', user.id).select().single())
}

/** Configuración del Trucazo: nacionalidad, perfil privado y avisos. */
export async function saveTrucoSettings(patch) {
  const user = await me()
  const row = check(await sb.from('truco_settings').upsert({ user_id: user.id, ...patch, updated_at: new Date().toISOString() }).select().single())
  return { ...TRUCO_DEFAULTS, ...row }
}

/** Recorta al centro y achica la foto a 256x256 en JPEG antes de subirla (igual que los juegos). */
async function resizeImage(file, size = 256) {
  const bitmap = await createImageBitmap(file)
  const side = Math.min(bitmap.width, bitmap.height)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  canvas.getContext('2d').drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, size, size)
  bitmap.close?.()
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('No se pudo procesar la foto.'))), 'image/jpeg', 0.85))
}
export async function uploadAvatar(file) {
  const user = await me()
  const path = `${user.id}/avatar.jpg`
  check(await sb.storage.from('avatars').upload(path, await resizeImage(file), { upsert: true, contentType: 'image/jpeg' }))
  const url = `${sb.storage.from('avatars').getPublicUrl(path).data.publicUrl}?v=${Date.now()}`
  return check(await sb.from('profiles').update({ avatar_url: url }).eq('id', user.id).select().single())
}
export async function removeAvatar() {
  const user = await me()
  return check(await sb.from('profiles').update({ avatar_url: null }).eq('id', user.id).select().single())
}

/** Suma Google a la cuenta, para entrar con cualquiera de los dos. Vuelve a la configuración. */
export async function linkGoogle() {
  sessionStorage.setItem('minia.afterLogin', 'configuracion')
  check(await sb.auth.linkIdentity({ provider: 'google', options: { redirectTo: window.location.origin + window.location.pathname } }))
}

// La función "cuenta" de Supabase (la misma de los juegos) manda los códigos y cambia la contraseña
async function account(op, payload = {}) {
  const { data, error } = await sb.functions.invoke('cuenta', { body: { op, ...payload }, region: FunctionRegion.UsWest2 })
  if (error) {
    let msg = error.message
    try {
      msg = (await error.context.json()).error ?? msg
    } catch {
      /* sin detalle */
    }
    throw new Error(explain({ message: msg }))
  }
  return data
}
const cleanEmail = (e) => String(e ?? '').trim().toLowerCase()
/** Manda un código para cargar o cambiar el mail de la cuenta. */
export async function sendEmailCode(raw) {
  const email = cleanEmail(raw)
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error('Ese mail no parece válido.')
  await account('email_code', { email })
  return email
}
/** Con el código, el mail queda guardado y confirmado. */
export async function confirmEmail(email, code) {
  await account('email_verify', { email: cleanEmail(email), code: String(code ?? '').trim() })
  return { email: cleanEmail(email), verified: true }
}
/** Cambia la contraseña: el servidor comprueba la actual y avisa por mail si hay uno confirmado. */
export async function changePassword(current, next) {
  if ((next ?? '').length < 6) throw new Error('La contraseña nueva tiene que tener al menos 6 caracteres.')
  await account('password_change', { current, next })
}
