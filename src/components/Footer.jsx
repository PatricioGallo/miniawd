import { CatMark } from './Logo.jsx'
import { GAMES, GYM_SOCIAL } from '../games.js'

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-brand">
          <CatMark size={22} />
          <span>Minia Web Designs</span>
        </div>
        <nav className="footer-links" aria-label="Juegos">
          {GAMES.map((g) => (
            <a key={g.id} href={g.url} target="_blank" rel="noopener">{g.name}</a>
          ))}
          <a href={GYM_SOCIAL.url} target="_blank" rel="noopener">{GYM_SOCIAL.name}</a>
        </nav>
        <span className="muted small">© {new Date().getFullYear()} Minia Web Designs</span>
      </div>
    </footer>
  )
}
