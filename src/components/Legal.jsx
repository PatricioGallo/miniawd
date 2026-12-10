import { go } from '../router.js'
import { GAMES, GYM_SOCIAL } from '../games.jsx'

// Páginas legales: #/terminos y #/privacidad.
// Si cambiás algo importante, actualizá UPDATED.
const UPDATED = '10 de diciembre de 2026'

const contactLink = (text = 'formulario de contacto') => (
  <a href="#/" onClick={(e) => { e.preventDefault(); go(''); setTimeout(() => document.getElementById('contacto')?.scrollIntoView({ behavior: 'smooth' }), 80) }}>
    {text}
  </a>
)

const DOCS = {
  terminos: {
    title: 'Términos y condiciones',
    body: () => (
      <>
        <p className="legal-intro">
          Estas condiciones explican cómo se usa el sitio de Minia Web Designs. Al usarlo o crear una cuenta,
          aceptás lo que dice esta página.
        </p>

        <h2>Quiénes somos</h2>
        <p>
          Minia Web Designs es un estudio que diseña y programa páginas, apps y juegos web. Desde este sitio
          presentamos nuestro trabajo ({GAMES.map((g) => g.name).join(', ')} y {GYM_SOCIAL.name}) y podés ver tus
          estadísticas de jugador.
        </p>

        <h2>Uso del sitio</h2>
        <ul>
          <li>Entrar y navegar el sitio es gratis. No pedimos tarjetas ni ningún medio de pago.</li>
          <li>Crear una cuenta es opcional. Sirve para ver tus estadísticas, y es la misma cuenta que usás en nuestros juegos.</li>
          <li>Cuidá tu contraseña: lo que se haga con tu cuenta corre por tu cuenta. Si creés que alguien entró sin permiso, avisanos.</li>
          <li>No intentes acceder a datos de otras personas, romper el sitio ni usarlo para mandar spam.</li>
          <li>Podemos suspender o borrar cuentas que no cumplan estas reglas.</li>
        </ul>

        <h2>Formulario de contacto</h2>
        <ul>
          <li>Usalo para consultas, ideas o problemas con nuestros sitios. Respondemos al mail que nos dejes.</li>
          <li>Mandar un mensaje no es un contrato ni nos obliga a hacer un trabajo. Los presupuestos, plazos y precios se acuerdan aparte y por escrito.</li>
          <li>Hay un límite de mensajes por hora para evitar abusos.</li>
        </ul>

        <h2>Notificaciones</h2>
        <p>
          Las notificaciones son opcionales. Las activás desde la campanita y las podés apagar cuando quieras,
          desde ahí o desde la configuración de tu navegador.
        </p>

        <h2>Nuestros juegos y otros sitios</h2>
        <p>
          Cada juego y {GYM_SOCIAL.name} tiene sus propias reglas, que se suman a estas. Ninguno de nuestros juegos
          es de apuestas: no se juega por dinero ni hay premios con valor fuera del juego. Los enlaces a sitios de
          otras empresas (por ejemplo, Google para entrar con tu cuenta) se rigen por sus propias condiciones.
        </p>

        <h2>Propiedad intelectual</h2>
        <p>
          Los nombres, logos, diseños, textos y el código de Minia Web Designs y de sus juegos son nuestros o de
          quienes nos dieron permiso para usarlos. No los copies ni los uses para otra cosa sin nuestra autorización.
        </p>

        <h2>Disponibilidad y responsabilidad</h2>
        <p>
          Hacemos lo posible para que todo funcione bien y sin cortes, pero el sitio se ofrece tal como está: puede
          haber errores, cambios o momentos en que no esté disponible. En la medida que lo permita la ley, no
          respondemos por daños indirectos que surjan de usar el sitio.
        </p>

        <h2>Cambios</h2>
        <p>
          Podemos actualizar estas condiciones. La fecha de arriba indica la última versión. Si el cambio es
          importante, lo vamos a avisar en el sitio.
        </p>

        <h2>Ley aplicable</h2>
        <p>Estas condiciones se rigen por las leyes de la República Argentina.</p>

        <h2>Contacto</h2>
        <p>
          Por cualquier duda escribinos desde el {contactLink()}. Para saber qué datos guardamos, mirá
          la <a href="#/privacidad">política de privacidad</a>.
        </p>
      </>
    ),
  },

  privacidad: {
    title: 'Política de privacidad',
    body: () => (
      <>
        <p className="legal-intro">
          Esta página explica qué datos guarda el sitio de Minia Web Designs, para qué los usamos y qué podés hacer con ellos.
        </p>

        <h2>Qué datos guardamos</h2>
        <ul>
          <li><b>Tu cuenta:</b> usuario, nombre y apellido. Si entrás con Google, tu nombre, tu mail y tu foto de perfil de Google. No accedemos a tus contactos, correos, archivos ni a nada más de tu cuenta de Google.</li>
          <li><b>Tus estadísticas:</b> lo que jugaste en nuestros juegos (partidas, resultados, niveles y rachas). Los genera cada juego y acá solo los mostramos.</li>
          <li><b>Contacto:</b> si nos escribís, tu nombre, apellido, mail y mensaje. Si tenías la sesión iniciada, también a qué cuenta corresponde.</li>
          <li><b>Notificaciones:</b> si las activás, los datos técnicos que tu navegador necesita para recibirlas.</li>
          <li><b>En tu dispositivo:</b> el navegador guarda tu sesión para que no tengas que entrar cada vez, y una copia de la página para abrirla rápido o sin conexión. No usamos cookies de publicidad ni de seguimiento.</li>
        </ul>

        <h2>Para qué los usamos</h2>
        <ul>
          <li>Para que puedas entrar y ver tus estadísticas.</li>
          <li>Para responder tus mensajes.</li>
          <li>Para mandarte avisos, si los activaste.</li>
          <li>Para ver, en conjunto, cuánta gente usa nuestros juegos y mejorarlos.</li>
        </ul>
        <p>No mostramos publicidad, no vendemos tus datos y no los compartimos con nadie para fines comerciales.</p>

        <h2>Quién puede ver qué</h2>
        <ul>
          <li>Tus estadísticas las ves vos. Los administradores de Minia ven números generales y los mensajes de contacto.</li>
          <li>Lo que se muestra dentro de cada juego (por ejemplo, el ranking) depende de las reglas de ese juego.</li>
          <li>Tu mail nunca se muestra a otras personas.</li>
        </ul>

        <h2>Dónde se guardan</h2>
        <ul>
          <li>Los datos se guardan en <a href="https://supabase.com" target="_blank" rel="noopener">Supabase</a>, el servicio que usamos como base de datos y para las cuentas. Puede guardarlos en servidores fuera de la Argentina.</li>
          <li>La página se publica en GitHub Pages, que puede registrar datos técnicos de las visitas, como la dirección IP.</li>
          <li>Las notificaciones viajan por el servicio de avisos de tu navegador (por ejemplo, Google, Apple o Mozilla).</li>
        </ul>

        <h2>Cuánto tiempo</h2>
        <p>
          Guardamos tu cuenta mientras exista. Guardamos los mensajes de contacto hasta que los resolvamos y dejen de
          hacer falta. Si apagás las notificaciones, borramos los datos de ese dispositivo.
        </p>

        <h2>Tus derechos</h2>
        <p>
          Podés pedirnos ver, corregir o borrar tus datos, o borrar tu cuenta, escribiéndonos desde
          el {contactLink()}. Te respondemos en un plazo máximo de 10 días corridos para ver tus datos y de 5 días
          hábiles para corregirlos o borrarlos, como indica la Ley 25.326 de Protección de Datos Personales.
        </p>
        <p className="muted small">
          La Agencia de Acceso a la Información Pública, órgano de control de la Ley 25.326, atiende las denuncias y
          reclamos de quienes consideren afectados sus derechos.
        </p>

        <h2>Menores de edad</h2>
        <p>
          Si tenés menos de 13 años, pedile a una persona adulta responsable que te acompañe antes de crear una
          cuenta o mandarnos un mensaje.
        </p>

        <h2>Cambios</h2>
        <p>
          Si cambiamos esta política, actualizamos la fecha de arriba. Si el cambio es importante, lo vamos a avisar en el sitio.
        </p>
      </>
    ),
  },
}

export default function Legal({ doc }) {
  const d = DOCS[doc] ?? DOCS.terminos
  return (
    <div className="page legal">
      <nav className="legal-tabs" aria-label="Legales">
        <a href="#/terminos" className={doc === 'terminos' ? 'active' : ''}>Términos y condiciones</a>
        <a href="#/privacidad" className={doc === 'privacidad' ? 'active' : ''}>Privacidad</a>
      </nav>
      <article className="legal-doc">
        <h1>{d.title}</h1>
        <p className="muted small">Última actualización: {UPDATED}</p>
        {d.body()}
      </article>
    </div>
  )
}
