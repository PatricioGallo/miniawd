import { CatMark } from './Logo.jsx'
import { GAMES, GYM_SOCIAL } from '../games.jsx'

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
            <a key={g.id} href={g.url} target="_blank" rel="noopener"><img className="app-icon" src={g.logo} alt="" width={18} height={18} />{g.name}</a>
          ))}
          <a href={GYM_SOCIAL.url} target="_blank" rel="noopener"><img className="app-icon" src={GYM_SOCIAL.logo} alt="" width={18} height={18} />{GYM_SOCIAL.name}</a>
        </nav>
        <nav className="footer-links footer-legal" aria-label="Legales">
          <a href="#/contacto">Contacto</a>
          <a href="#/terminos">Términos y condiciones</a>
          <a href="#/privacidad">Privacidad</a>
        </nav>
        <span className="muted small">© {new Date().getFullYear()} Minia Web Designs</span>
      </div>
    </footer>
  )
}
