// Página de contacto (#/contacto): el formulario que les llega a los administradores.
import { CatMark } from './Logo.jsx'
import Contact from './Contact.jsx'
import { go } from '../router.js'

export default function ContactPage({ user, profile }) {
  return (
    <div className="contact-page">
      <section className="l-section contact-hero">
        <div className="final-cta">
          <CatMark size={56} />
          <h1 className="l-title huge" style={{ marginTop: 22 }}>
            ¿Tenés una idea?
            <br />
            <span className="grad">La hacemos jugable.</span>
          </h1>
          <p className="l-lead" style={{ margin: '0 auto 36px', textAlign: 'center' }}>
            Juegos, apps, redes sociales o lo que se te ocurra. Contanos tu idea y la convertimos en algo que la gente
            quiera usar todos los días.
          </p>
        </div>
        <Contact profile={profile} />
        {!user && (
          <p className="center" style={{ marginTop: 22 }}>
            <button className="link chev" onClick={() => go('entrar')}>Crear mi cuenta de jugador</button>
          </p>
        )}
      </section>
    </div>
  )
}
