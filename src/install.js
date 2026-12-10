// Instalación como web app (PWA).
// El navegador avisa una sola vez que la página se puede instalar (beforeinstallprompt):
// guardamos ese aviso acá, a nivel de módulo, para poder usarlo cuando la persona toque "Instalar".
import { useEffect, useState } from 'react'

let deferred = null
const listeners = new Set()
const notify = () => listeners.forEach((f) => f())

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    deferred = e
    notify()
  })
  window.addEventListener('appinstalled', () => {
    deferred = null
    notify()
  })
}

export function registerServiceWorker() {
  if (!('serviceWorker' in navigator) || !import.meta.env.PROD) return
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {})
  })
}

const isStandalone = () =>
  window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

/** Devuelve si se puede ofrecer "Instalar app" y la acción para hacerlo. */
export function useInstall() {
  const [, force] = useState(0)
  const [hint, setHint] = useState(false)
  useEffect(() => {
    const f = () => force((x) => x + 1)
    listeners.add(f)
    return () => listeners.delete(f)
  }, [])

  const standalone = isStandalone()
  const ios = !standalone && isIOS()
  const available = !standalone && (Boolean(deferred) || ios)

  const install = async () => {
    if (deferred) {
      deferred.prompt()
      await deferred.userChoice.catch(() => {})
      deferred = null
      notify()
    } else if (ios) setHint(true)
  }
  return { available, install, hint, closeHint: () => setHint(false), standalone, ios }
}
