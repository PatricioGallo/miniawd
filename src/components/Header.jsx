import { useEffect, useRef, useState } from 'react'
import * as api from '@api'
import Logo from './Logo.jsx'
import Avatar from './Avatar.jsx'
import { go } from '../router.js'
import { scrollToSection } from '../fx.jsx'
import { useInstall } from '../install.js'
import Notifications from './Notifications.jsx'

export default function Header({ route, user, stats, isAdmin }) {
  const [open, setOpen] = useState(false)
  const { available, install, hint, closeHint } = useInstall()
  const menuRef = useRef(null)
  useEffect(() => {
    if (!open) return
    const close = (e) => !menuRef.current?.contains(e.target) && setOpen(false)
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [open])

  const profile = stats?.profile
  const name = profile?.first_name || profile?.username || user?.user_metadata?.username || 'Mi cuenta'
  const link = (to, label, extra = '') => (
    <a href={`#/${to}`} className={`nav-link ${extra} ${route === to ? 'active' : ''}`} aria-current={route === to ? 'page' : undefined}>
      {label}
    </a>
  )

  return (
    <header className="site-header">
      <div className="header-inner">
        <a href={user ? '#/estadisticas' : '#/'} className="brand" aria-label={user ? 'Minia Web Designs, mis estadísticas' : 'Minia Web Designs, inicio'}>
          <Logo />
        </a>
        <nav className="nav">
          {!user && (
            <>
              {link('', 'Inicio')}
              <button className="nav-link" onClick={() => scrollToSection('juegos')}>Juegos</button>
              <button className="nav-link" onClick={() => scrollToSection('estudio')}>Estudio</button>
              <button className="nav-link" onClick={() => scrollToSection('gym')}>Gym Social</button>
            </>
          )}
          {link('contacto', 'Contacto')}
          {user && link('estadisticas', 'Mis estadísticas')}
          {user && link('configuracion', 'Configuración')}
          {isAdmin && link('admin', 'Administración')}
        </nav>
        <div className="header-user">
          {available && (
            <button className="btn small install-btn" onClick={install} title="Instalar como app">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 3v12m0 0-4.5-4.5M12 15l4.5-4.5M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
              </svg>
              <span>Instalar app</span>
            </button>
          )}
          {user && <Notifications isAdmin={isAdmin} />}
          {user ? (
            <div className="user-menu" ref={menuRef}>
              <button className="user-btn" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
                <Avatar url={profile?.avatar_url} name={name} size={30} />
                <span className="user-name">{name}</span>
              </button>
              {open && (
                <div className="menu" role="menu">
                  <div className="menu-head">
                    <strong>{name}</strong>
                    {profile?.username && <span className="muted small">@{profile.username}</span>}
                  </div>
                  <button role="menuitem" onClick={() => { setOpen(false); go('estadisticas') }}>Mis estadísticas</button>
                  <button role="menuitem" onClick={() => { setOpen(false); go('configuracion') }}>Configuración</button>
                  {isAdmin && <button role="menuitem" onClick={() => { setOpen(false); go('admin') }}>Administración</button>}
                  <button role="menuitem" onClick={async () => { setOpen(false); await api.signOut(); go('') }}>Cerrar sesión</button>
                </div>
              )}
            </div>
          ) : (
            <button className="btn small" onClick={() => go('entrar')}>Entrar</button>
          )}
        </div>
      </div>
      {hint && (
        <div className="card install-hint" role="dialog" aria-label="Cómo instalar en iPhone">
          <p>
            En Safari tocá <strong>Compartir</strong> (el cuadrado con la flecha) y después <strong>Agregar a inicio</strong>. La
            página queda como una app más en tu iPhone.
          </p>
          <button className="btn-ghost small" onClick={closeHint} aria-label="Cerrar">✕</button>
        </div>
      )}
    </header>
  )
}
