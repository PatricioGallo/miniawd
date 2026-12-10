// Servidor de Minia Web Designs (Supabase Edge Function "minia").
// Manda las notificaciones push de la página (Web Push con claves VAPID):
//  - new_contact: lo llama la base cuando llega un mensaje de contacto → avisa a los administradores.
//  - push_subscribe / push_unsubscribe: activar o apagar los avisos en un dispositivo.
//  - push_test: aviso de prueba a uno mismo.
//  - push_broadcast: aviso a todos los que activaron las notificaciones (solo administradores).
// Usa la misma clave VAPID del proyecto (secreto VAPID_PRIVATE_KEY) que El Trucazo,
// pero sus propias suscripciones (hub_push_subs): cada sitio avisa solo a quien lo activó ahí.
// Se despliega con verify_jwt = false: la base la llama con la clave del trabajo programado
// y a las personas se las identifica con su sesión (auth.getUser).

import { createClient } from 'npm:@supabase/supabase-js@2'

const VAPID_PUBLIC_KEY = 'BMEYTUOVqG7dyI29aYZ0YlyYn2-v1Ci9gk7l_0SAyBorwVrAAPqTDVM7K12Z6978b1wOsuceMxcWc8C9ROCv5CE'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

const SB_URL = Deno.env.get('SUPABASE_URL')!
const SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const admin = createClient(SB_URL, SERVICE, { auth: { persistSession: false } })

type Payload = { title: string; body: string; tag?: string; url?: string }

let webpush: any = null
async function client() {
  if (webpush) return webpush
  const secret = Deno.env.get('VAPID_PRIVATE_KEY')
  if (!secret) return null
  const mod: any = await import('npm:web-push@3.6.7')
  const wp = mod.default ?? mod
  wp.setVapidDetails(SB_URL, VAPID_PUBLIC_KEY, secret)
  webpush = wp
  return wp
}

/** Manda el aviso a esas suscripciones. Borra las que ya no existen. Devuelve a cuántas llegó. */
async function deliver(subs: any[], payload: Payload, ttl = 3600) {
  const wp = await client()
  if (!wp) return 0
  let sent = 0
  for (let i = 0; i < subs.length; i += 50) {
    await Promise.all(
      subs.slice(i, i + 50).map(async (s: any) => {
        try {
          await wp.sendNotification(s.subscription, JSON.stringify({ url: './', ...payload }), { TTL: ttl })
          sent++
        } catch (e: any) {
          if (e?.statusCode === 404 || e?.statusCode === 410) await admin.from('hub_push_subs').delete().eq('endpoint', s.endpoint)
          else console.error('push', e?.statusCode, e?.body ?? String(e))
        }
      })
    )
  }
  return sent
}

async function pushTo(userIds: string[], payload: Payload) {
  const ids = [...new Set(userIds.filter(Boolean))]
  if (!ids.length) return 0
  const { data } = await admin.from('hub_push_subs').select('endpoint, subscription').in('user_id', ids)
  return deliver(data ?? [], payload)
}

async function isAdmin(userId: string) {
  const { data } = await admin.from('truco_admins').select('user_id').eq('user_id', userId).maybeSingle()
  return Boolean(data)
}

/** La clave del trabajo programado (la guarda la base; solo la ve el servidor). */
async function cronKeyOk(req: Request) {
  const given = req.headers.get('x-cron-key') ?? ''
  if (!given) return false
  const { data } = await admin.from('truco_config').select('value').eq('key', 'cron_key').maybeSingle()
  return Boolean(data?.value) && data.value === given
}

async function userFrom(req: Request) {
  const token = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '')
  if (!token || token.startsWith('sb_')) return null
  const { data } = await admin.auth.getUser(token)
  return data.user?.id ?? null
}

const short = (t: string, n: number) => {
  const s = t.replace(/\s+/g, ' ').trim()
  return s.length > n ? `${s.slice(0, n - 1)}…` : s
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try {
    const body = await req.json().catch(() => ({}))

    // Lo llama la base: llegó un mensaje de contacto → aviso a los administradores
    if (body?.op === 'new_contact') {
      if (!(await cronKeyOk(req))) return json({ error: 'No autorizado' }, 403)
      const { data: c } = await admin.from('hub_contact').select('id, first_name, last_name, message').eq('id', Number(body.id)).maybeSingle()
      if (!c) return json({ ok: false })
      const { data: admins } = await admin.from('truco_admins').select('user_id')
      const sent = await pushTo((admins ?? []).map((a: any) => a.user_id), {
        title: `Mensaje de ${c.first_name} ${c.last_name}`,
        body: short(c.message, 140),
        tag: `contact-${c.id}`,
        url: './#/admin/mensajes',
      })
      return json({ ok: true, sent })
    }

    const userId = await userFrom(req)
    if (!userId) return json({ error: 'Iniciá sesión para activar las notificaciones.' }, 401)

    switch (body?.op) {
      case 'push_subscribe': {
        const sub = body.subscription
        if (!sub?.endpoint || !/^https:\/\//.test(sub.endpoint) || !sub.keys?.p256dh || !sub.keys?.auth)
          return json({ error: 'Suscripción inválida.' }, 400)
        const { error } = await admin.from('hub_push_subs').upsert({ endpoint: sub.endpoint, user_id: userId, subscription: sub })
        if (error) throw error
        return json({ ok: true })
      }
      case 'push_unsubscribe':
        await admin.from('hub_push_subs').delete().eq('endpoint', String(body.endpoint ?? '')).eq('user_id', userId)
        return json({ ok: true })
      case 'push_test': {
        const sent = await pushTo([userId], { title: 'Minia Web Designs', body: '¡Listo! Las notificaciones funcionan en este dispositivo.', tag: 'test' })
        return json({ ok: true, configured: Boolean(Deno.env.get('VAPID_PRIVATE_KEY')), sent })
      }
      case 'push_broadcast': {
        if (!(await isAdmin(userId))) return json({ error: 'Solo para administradores' }, 403)
        const title = String(body.title ?? '').trim().slice(0, 60)
        const text = String(body.body ?? '').trim().slice(0, 200)
        if (!title || !text) return json({ error: 'Faltan el título o el mensaje del aviso.' }, 400)
        const payload = { title, body: text, tag: `news-${Date.now()}` }
        if (body.onlyMe) {
          const sent = await pushTo([userId], payload)
          return json({ ok: true, configured: Boolean(Deno.env.get('VAPID_PRIVATE_KEY')), sent })
        }
        const subs: any[] = []
        for (let from = 0; ; from += 1000) {
          const { data, error } = await admin.from('hub_push_subs').select('endpoint, subscription').range(from, from + 999)
          if (error) throw error
          subs.push(...(data ?? []))
          if (!data || data.length < 1000) break
        }
        const sent = await deliver(subs, payload, 24 * 3600)
        return json({ ok: true, configured: Boolean(Deno.env.get('VAPID_PRIVATE_KEY')), sent, total: subs.length })
      }
      case 'push_count': {
        if (!(await isAdmin(userId))) return json({ error: 'Solo para administradores' }, 403)
        const { count } = await admin.from('hub_push_subs').select('endpoint', { count: 'exact', head: true })
        return json({ ok: true, count: count ?? 0 })
      }
      default:
        return json({ error: 'Operación desconocida' }, 400)
    }
  } catch (e) {
    console.error(e)
    return json({ error: 'Algo salió mal. Probá de nuevo.' }, 500)
  }
})
