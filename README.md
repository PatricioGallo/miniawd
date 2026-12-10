# Minia Web Designs

Página central de los juegos **Sudokazo**, **El Trucazo** y **Chinchón**: links a cada juego,
ingreso con la misma cuenta (usuario o Google) y estadísticas de juego.

- **Jugadores** (`#/estadisticas`): horas jugadas, partidas, rachas, rango y niveles de cada juego,
  calendario de actividad, horas por semana, evolución de puntos del Truco, horarios y récords de Sudoku.
- **Administración** (`#/admin`, solo admins): usuarios registrados y activos, nuevos registros,
  horas y partidas por juego y por día, crecimiento, retención por semana de registro, horarios,
  cruce de juegos, método de ingreso, y una pestaña por juego (niveles, mesas, dispositivos, top de jugadores).

## Cómo funciona

Usa el mismo proyecto de Supabase que los juegos, así que las cuentas ya existen.
La página solo **lee**: `supabase/hub.sql` crea un esquema privado `hub` con vistas que unifican
las partidas de los tres juegos y tres funciones:

| Función | Quién | Qué devuelve |
|---|---|---|
| `hub_my_stats()` | usuario logueado | sus estadísticas |
| `hub_admin_stats(p_days)` | admins | estadísticas de todo el sitio |
| `hub_is_admin()` | usuario logueado | si es admin |

Los admins son los de la tabla `truco_admins` (los mismos del Trucazo). Para sumar uno:

```sql
insert into truco_admins (user_id) select id from profiles where username = 'usuario';
```

De dónde sale el tiempo de juego:
- **Sudoku**: el cronómetro de cada partida ganada (las no terminadas no se guardan).
- **Truco**: segundos jugando que mide la app (`truco_visits.play_seconds`), incluye partidas contra la máquina.
  Las partidas que se cuentan son las online con ranking.
- **Chinchón**: duración de cada mesa online (10 minutos estimados si la partida no tiene mesa).

## Desarrollo

```bash
npm install
npm run dev        # contra Supabase real
npm run dev:mock   # con datos inventados, sin cuenta
npm test
npm run build
```

Se publica en GitHub Pages con cada push a `main` (`.github/workflows/deploy.yml`).

**Login con Google:** agregar la URL publicada (por ejemplo `https://patriciogallo.github.io/miniawd/`)
en Supabase → Authentication → URL Configuration → Redirect URLs.

## Web app instalable

La página se puede instalar como app (Android, iPhone, Windows, Mac):

- `public/manifest.webmanifest`: nombre, colores, íconos y accesos directos.
- `public/sw.js`: guarda la página para abrirla sin conexión. Los datos de Supabase nunca se guardan.
- `public/icons/`: íconos (el gato de perfil). Al cambiar el logo, regeneralos en 192, 512, maskable y 180 (iPhone).
- El botón **Instalar app** aparece en el encabezado cuando el navegador lo permite. En iPhone muestra cómo hacerlo desde Safari.

Si cambiás `sw.js`, subí el número de `CACHE` (`minia-v1` → `minia-v2`) para que los usuarios reciban la versión nueva.

## Gym Social

En `src/games.jsx`: `GYM_SOCIAL` (link a gymsocial.com.ar, logo y frase).

## Contacto y notificaciones

- **Formulario** (página `#/contacto`, con botón desde el inicio, el menú y el pie): guarda el mensaje en `hub_contact` con la función `hub_send_contact`. Pueden usarlo personas sin cuenta, con un límite de 3 mensajes por hora por mail y 60 por hora en total.
- **Administración → Mensajes**: muestra los mensajes de Minia y también los del contacto de El Trucazo (`truco_contact`). Desde ahí podés responder por mail, marcar como resuelto o borrar. También podés mandar un aviso push a todos los dispositivos.
- **Campanita** (en el encabezado, con la sesión iniciada): los administradores ven los mensajes sin resolver al instante. Cualquier usuario puede activar los avisos en su dispositivo. En iPhone hace falta instalar la app primero.
- **Avisos push**: los manda la Edge Function `supabase/functions/minia` (desplegada con `verify_jwt` apagado). Usa las mismas claves VAPID que El Trucazo: la pública está en `src/config.js` y la privada en el secreto `VAPID_PRIVATE_KEY`. Cuando entra un mensaje nuevo, la base de datos llama a la función y se avisa a los administradores.

La base de datos se arma con `supabase/hub_contact.sql`.

## Sesión y configuración

- Con la sesión iniciada no se muestra el inicio: la página abre siempre en **Mis estadísticas**.
- **Configuración** (`#/configuracion`, en el menú y en el menú de la foto) junta todo lo que se puede cambiar de la cuenta, en `src/components/Settings.jsx`. Usa las mismas tablas que los juegos, así que los cambios se ven también allá:
  - **Cuenta:** nombre, apellido y foto (`profiles` y el bucket `avatars`); mail confirmado con código; vincular Google; contraseña; cerrar sesión. El mail y la contraseña pasan por la Edge Function `cuenta` de los juegos.
  - **Perfil en los juegos:** para El Trucazo, nacionalidad, perfil privado y biografía con redes (`truco_settings`, `truco_bio`, `truco_links`). Para Sudokazo, perfil privado y biografía con redes (`sudoku_private`, `sudoku_bio`, `sudoku_links`).
  - **Notificaciones:** los avisos de Minia en este dispositivo y qué avisos manda El Trucazo (`truco_settings.notify_*`).
  - **App** (instalar) y **Ayuda** (contacto y legales).
- La música y las voces del Truco no están, porque se guardan en cada celular dentro de la app del Truco.

## Legales

`#/terminos` (términos y condiciones) y `#/privacidad` (política de privacidad), en `src/components/Legal.jsx`. Los enlaces están en el pie de página y debajo del formulario de contacto. Si cambiás el texto, actualizá `UPDATED`.
