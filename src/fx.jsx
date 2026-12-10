// Efectos de la página de inicio: aparición al hacer scroll, palabras que se encienden,
// números que cuentan y tarjetas que se inclinan con el puntero.
import { useEffect, useRef, useState } from 'react'

const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/**
 * Agrega la clase "in" a cada .reveal dentro de ref cuando entra en pantalla.
 * Mira la posición en cada scroll (y cada tanto), así también encuentra los
 * elementos que aparecen después, cuando llegan los datos.
 */
export function useReveal(ref) {
  useEffect(() => {
    let raf = 0
    const check = () => {
      raf = 0
      const root = ref.current
      if (!root) return
      const limit = window.innerHeight * 0.92
      root.querySelectorAll('.reveal:not(.in)').forEach((el) => {
        const r = el.getBoundingClientRect()
        if (r.top < limit && r.bottom > 0) el.classList.add('in')
      })
    }
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(check)
    }
    check()
    const timer = setInterval(check, 400)
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      cancelAnimationFrame(raf)
      clearInterval(timer)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [ref])
}

/** Progreso (0–1) de una sección alta mientras se recorre con el scroll. */
export function useScrollProgress(ref) {
  const [p, setP] = useState(0)
  useEffect(() => {
    let raf = 0
    const onScroll = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const el = ref.current
        if (!el) return
        const r = el.getBoundingClientRect()
        const vh = window.innerHeight
        const total = r.height - vh * 0.6
        setP(Math.min(1, Math.max(0, (vh * 0.75 - r.top) / Math.max(1, total))))
      })
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [ref])
  return p
}

/** Número que cuenta desde 0 cuando aparece en pantalla. */
export function CountUp({ to, suffix = '', duration = 1400 }) {
  const ref = useRef(null)
  const [v, setV] = useState(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (reduced()) return setV(to)
    let raf = 0
    const start = () => {
      const t0 = performance.now()
      const step = (t) => {
        const k = Math.min(1, (t - t0) / duration)
        setV(Math.round(to * (1 - Math.pow(1 - k, 3))))
        if (k < 1) raf = requestAnimationFrame(step)
      }
      raf = requestAnimationFrame(step)
    }
    // empieza a contar cuando el número entra en pantalla
    const timer = setInterval(() => {
      const r = el.getBoundingClientRect()
      if (r.top < window.innerHeight * 0.9 && r.bottom > 0) {
        clearInterval(timer)
        start()
      }
    }, 150)
    return () => {
      clearInterval(timer)
      cancelAnimationFrame(raf)
    }
  }, [to, duration])
  return (
    <span ref={ref}>
      {v}
      {suffix}
    </span>
  )
}

/** Manejadores para inclinar una tarjeta en 3D siguiendo el puntero. */
export const tilt = {
  onPointerMove(e) {
    if (e.pointerType !== 'mouse' || reduced()) return
    const el = e.currentTarget
    const r = el.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width
    const y = (e.clientY - r.top) / r.height
    el.style.setProperty('--ry', `${(x - 0.5) * 6}deg`)
    el.style.setProperty('--rx', `${(0.5 - y) * 6}deg`)
    el.style.setProperty('--mx', `${x * 100}%`)
    el.style.setProperty('--my', `${y * 100}%`)
  },
  onPointerLeave(e) {
    const el = e.currentTarget
    el.style.setProperty('--rx', '0deg')
    el.style.setProperty('--ry', '0deg')
  },
}

/** Lleva a una sección del inicio (desde cualquier página). */
export function scrollToSection(id) {
  const run = () => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  if (window.location.hash && window.location.hash !== '#/' && window.location.hash !== '#') {
    window.location.hash = '#/'
    setTimeout(run, 120)
  } else run()
}
