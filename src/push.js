// Notificaciones push en este dispositivo: activar, apagar y saber en qué estado están.
// Necesitan el service worker (solo en la versión publicada) y permiso del navegador.
// En iPhone solo funcionan con la página instalada en la pantalla de inicio.
import * as api from '@api'
import { VAPID_PUBLIC_KEY } from './config.js'

const toBytes = (b64) => {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4)
  const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(raw, (c) => c.charCodeAt(0))
}

export const pushSupported = () =>
  typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent)
const isStandalone = () => window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true

async function registration() {
  if (api.MOCK) return null
  return navigator.serviceWorker.getRegistration()
}

/**
 * Estado de los avisos en este dispositivo:
 * 'on' | 'off' | 'denied' (bloqueados en el navegador) | 'install' (iPhone: hay que instalar la app) | 'unsupported'
 */
export async function pushState() {
  if (api.MOCK) return localStorage.getItem('minia.mockPush') === 'on' ? 'on' : 'off'
  if (!pushSupported()) return isIOS() && !isStandalone() ? 'install' : 'unsupported'
  if (Notification.permission === 'denied') return 'denied'
  const reg = await registration()
  if (!reg) return 'unsupported'
  const sub = await reg.pushManager.getSubscription()
  return sub ? 'on' : 'off'
}

export async function enablePush() {
  if (api.MOCK) {
    localStorage.setItem('minia.mockPush', 'on')
    return 'on'
  }
  const permission = await Notification.requestPermission()
  if (permission !== 'granted') return permission === 'denied' ? 'denied' : 'off'
  const reg = (await registration()) ?? (await navigator.serviceWorker.ready)
  const sub =
    (await reg.pushManager.getSubscription()) ??
    (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toBytes(VAPID_PUBLIC_KEY) }))
  await api.pushSubscribe(sub.toJSON())
  return 'on'
}

export async function disablePush() {
  if (api.MOCK) {
    localStorage.removeItem('minia.mockPush')
    return 'off'
  }
  const reg = await registration()
  const sub = await reg?.pushManager.getSubscription()
  if (sub) {
    await api.pushUnsubscribe(sub.endpoint).catch(() => {})
    await sub.unsubscribe()
  }
  return 'off'
}
