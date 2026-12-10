import { useEffect, useRef, useState } from 'react'
import * as api from '@api'
import Logo from './Logo.jsx'
import Avatar from './Avatar.jsx'
import { go } from '../router.js'

export default function Header({ route, user, stats, isAdmin }) {
  const [open, setOpen] = useState(false)
  const menuRef = useRef(null)
  useEffect(() => {
    if (!open) return
    const close = (e) => !menuRef.current?.contains(e.target) && setOpen(false)
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [open])

  const profile = stats?.profile
  const name = profile?.first_name || profile?.username || user?.user_metadata?.username || 'Mi cuenta'
  const link = (to, label) => (
    <a href={`#/${to}`} className={`nav-link ${route === to ? 'active' : ''}`} aria-current={route === to ? 'page' : undefined}>
      {label}
    </a>
  )

  return (
    <header className="site-header">
      <div className="header-inner">
        <a href="#/" className="brand" aria-label="Minia Web Designs, inicio">
          <Logo />
        </a>
        <nav className="nav">
          {link('', 'Juegos')}
          {user && link('estadisticas', 'Mis estadísticas')}
          {isAdmin && link('admin', 'Administración')}
        </nav>
        <div className="header-user">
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
                  {isAdmin && <button role="menuitem" onClick={() => { setOpen(false); go('admin') }}>Administración</button>}
                  <button role="menuitem" onClick={() => { setOpen(false); api.signOut(); go('') }}>Cerrar sesión</button>
                </div>
              )}
            </div>
          ) : (
            <button className="btn small" onClick={() => go('entrar')}>Entrar</button>
          )}
        </div>
      </div>
    </header>
  )
}
