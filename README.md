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

## Contacto y Gym Social

En `src/games.js`: `GYM_SOCIAL` (link a gymsocial.com.ar) y `CONTACT_URL` (el botón "Hablemos"; ahora apunta al GitHub, cambialo por tu mail o WhatsApp).
